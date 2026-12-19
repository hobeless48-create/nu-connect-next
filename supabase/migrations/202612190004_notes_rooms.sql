alter table nu_campus.rooms add column friends_only boolean not null default false,
 add column locked boolean not null default false, add column secret text;
create table nu_campus.notes(author uuid primary key references nu_campus.players on delete cascade,
 content text not null check(length(content) between 1 and 60),expires timestamptz not null default now()+interval '24 hours');
create table nu_campus.admitted(player uuid primary key references nu_campus.players on delete cascade,
 room uuid references nu_campus.rooms on delete cascade,until_at timestamptz not null default now()+interval '90 seconds');
alter table nu_campus.notes enable row level security;
alter table nu_campus.admitted enable row level security;
revoke all on nu_campus.notes,nu_campus.admitted from public,anon,authenticated;
create function nu_campus.is_friend(a uuid,b uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from nu_campus.friendships where accepted and ((sender=a and recipient=b) or (sender=b and recipient=a)))
$$;
create function nu_campus.allowed(a uuid,r uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from nu_campus.rooms where id=r and (owner=a or
 ((not friends_only or nu_campus.is_friend(a,owner)) and exists(select from nu_campus.admitted where player=a and room=r and until_at>now()))))
$$;
revoke all on function nu_campus.is_friend(uuid,uuid),nu_campus.allowed(uuid,uuid) from public,anon,authenticated;
create or replace function nu_campus.dispatch(actor uuid, action text, args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 r nu_campus.rooms;
 rid uuid := nullif(args->>'room','')::uuid;
 target uuid := nullif(args->>'to','')::uuid;
 body text:=left(trim(args->>'text'),500);
 result jsonb;
begin
 if not exists(select 1 from nu_campus.access_key where digest=sha256(convert_to(current_setting('request.headers',true)::jsonb->>'x-campus-key','UTF8'))) then raise insufficient_privilege; end if;
 if action='guest' then
  insert into nu_campus.players(id,name) values(actor,'ผู้เล่น '||left(actor::text,6)) on conflict(id) do update set seen=now() returning jsonb_build_object('uid',id,'name',name,'avatar',avatar) into result;
  return result;
 end if;
 if action='avatar' then update nu_campus.players set avatar=(args->>'avatar')::int where id=actor;return true::text::jsonb;end if;
 if action='logout' then delete from nu_campus.admitted where player=actor;delete from nu_campus.notes where author=actor; update nu_campus.players set seen=null where id=actor;delete from nu_campus.rooms where owner=actor;return 'true';end if;
 if action='note' then
  delete from nu_campus.notes where author=actor or expires<=now();
  if coalesce(body,'')<>'' then insert into nu_campus.notes(author,content) values(actor,body); end if;
  return 'true';
 elsif action='lock' then
  update nu_campus.rooms set locked=(args->>'locked')::boolean where owner=actor and id=rid;
  return to_jsonb(found);
 elsif action='join' then
  select * into r from nu_campus.rooms where id=rid and updated>now()-interval '75 seconds' for update;
  if not found then return 'false'; end if;
  if r.owner=actor then return 'true'; end if;
  if r.locked or (r.friends_only and not nu_campus.is_friend(actor,r.owner)) then return 'false'; end if;
  if r.secret is not null and r.secret is distinct from args->>'proof' then return 'false'; end if;
  insert into nu_campus.admitted(player,room) values(actor,rid)
   on conflict(player) do update set room=excluded.room,until_at=now()+interval '90 seconds';
  return 'true';
 elsif action='depart' then
  delete from nu_campus.admitted where player=actor and room=rid;
  return 'true';
 elsif action='create' then
  if coalesce(trim(args->>'name'),'')='' then raise invalid_parameter_value;end if;
  delete from nu_campus.rooms where owner=actor;
  insert into nu_campus.rooms(owner,name,friends_only,secret) values(actor,left(trim(args->>'name'),60),coalesce((args->>'friends')::boolean,false),args->>'proof') on conflict(owner) do update set id=gen_random_uuid(),name=excluded.name,link='',updated=now() returning * into r;
  return to_jsonb(r)-'secret';
 elsif action='live' then
  update nu_campus.rooms set link=args->>'link',updated=now() where owner=actor and id=rid;
 elsif action='close' then delete from nu_campus.rooms where owner=actor and id=rid;
 elsif action='state' then
  update nu_campus.players set seen=now() where id=actor and seen is not null and seen<now()-interval '8 seconds';
  update nu_campus.rooms set updated=now() where id=rid and owner=actor and updated<now()-interval '12 seconds';
  update nu_campus.admitted set until_at=now()+interval '90 seconds' where player=actor and room=rid and until_at between now() and now()+interval '60 seconds';
  return jsonb_build_object(
   'notes',coalesce((select jsonb_agg(jsonb_build_object('id',author,'name',p.name,'text',content,'expires',extract(epoch from expires)*1000) order by expires desc)
    from nu_campus.notes join nu_campus.players p on p.id=author where expires>now() and (author=actor or nu_campus.is_friend(actor,author))),'[]'),
   'people',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name)) from nu_campus.players where id<>actor and avatar is not null and seen>now()-interval '35 seconds'),'[]'),
   'rooms',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'owner',owner,'tutor',p.name,'link',case when a.id=rid and nu_campus.allowed(actor,a.id) then link else '' end,
    'joined',nu_campus.allowed(actor,a.id),'locked',locked,'friends',friends_only,'password',secret is not null,
    'eligible',not friends_only or owner=actor or nu_campus.is_friend(actor,owner),
    'count',1+(select count(*) from nu_campus.presence pr where pr.zone=a.id::text and pr.player<>a.owner and pr.touched>now()-interval '12 seconds'))) from nu_campus.rooms a join nu_campus.players p on p.id=a.owner where updated>now()-interval '75 seconds'),'[]'),
   'messages',coalesce((select jsonb_agg(item order by created) from (select m.created,jsonb_build_object('id',m.id,'from',sender,'to',recipient,'sender',s.name,'recipient',t.name,'text',m.body,'room',room,'status',status,'read',opened,'time',extract(epoch from created)*1000) item from nu_campus.messages m join nu_campus.players s on s.id=sender join nu_campus.players t on t.id=recipient where actor in(sender,recipient) order by m.created desc limit 100) recent),'[]'));
 elsif action='send' then
  if rid is not null then select * into strict r from nu_campus.rooms where id=rid and owner=actor and updated>now()-interval '75 seconds';body=r.name;end if;
  if target is null or target=actor or coalesce(body,'')='' then raise invalid_parameter_value;end if;
  insert into nu_campus.messages(sender,recipient,body,room,status) values(actor,target,body,rid,case when rid is null then '' else 'pending' end);
 elsif action='reply' then
  update nu_campus.messages set status=args->>'status',opened=true where id=(args->>'id')::uuid and recipient=actor and status='pending' and args->>'status' in ('accepted','declined');
 elsif action='read' then update nu_campus.messages set opened=true where recipient=actor and room is null and not opened;return 'true';
 else raise invalid_parameter_value;
 end if;
 if not found then raise invalid_parameter_value;end if;
 return 'true';
end $$;
create or replace function nu_campus.motion(actor uuid,action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare z text:=args->>'zone'; t uuid:=(args->>'tab')::uuid; s jsonb:=args->'pose'; taken boolean:=false;
begin
 if not exists(select 1 from nu_campus.access_key where digest=sha256(convert_to(current_setting('request.headers',true)::jsonb->>'x-campus-key','UTF8'))) then raise insufficient_privilege; end if;
 if action='leave' then delete from nu_campus.presence where player=actor and zone=z and tab=t;return '{}';end if;
 if z not in ('hall','plaza') and not exists(select 1 from nu_campus.rooms where id::text=z and nu_campus.allowed(actor,id) and updated>now()-interval '75 seconds') then raise invalid_parameter_value;end if;
 perform pg_advisory_xact_lock(hashtext(z));
 delete from nu_campus.presence where touched<now()-interval '12 seconds';
 if (select count(*) from nu_campus.presence where zone=z and player<>actor)>=100 then return '{"full":true}';end if;
 if s->>3='1' then
 select exists(select 1 from nu_campus.presence where zone=z and player<>actor and pose->>3='1' and abs((pose->>0)::float-(s->>0)::float)<0.4 and abs((pose->>1)::float-(s->>1)::float)<0.4) into taken;
 end if;
 if not taken then
 insert into nu_campus.presence(zone,player,tab,pose) values(z,actor,t,s) on conflict(zone,player) do update set pose=excluded.pose,tab=t,touched=now();
 end if;
 return jsonb_build_object('seatTaken',taken,'all',coalesce((select jsonb_agg(jsonb_build_array(player)||pose) from nu_campus.presence where zone=z and player<>actor),'[]'));
end $$;
