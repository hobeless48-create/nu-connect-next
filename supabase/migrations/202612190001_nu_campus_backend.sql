create schema nu_campus;
revoke all on schema nu_campus from public,anon,authenticated;
create table nu_campus.players(id uuid primary key, name text not null, avatar int check(avatar in(0,1)), seen timestamptz default now());
create table nu_campus.rooms(id uuid primary key default gen_random_uuid(), owner uuid unique references nu_campus.players, name text not null, link text default '', updated timestamptz default now());
create table nu_campus.messages(id uuid primary key default gen_random_uuid(), sender uuid references nu_campus.players, recipient uuid references nu_campus.players, body text, room uuid, status text, opened boolean default false, created timestamptz default now());
create index nu_inbox on nu_campus.messages(recipient,created desc);
create index nu_outbox on nu_campus.messages(sender,created desc);
create table nu_campus.access_key(digest bytea primary key);
alter table nu_campus.players enable row level security;
alter table nu_campus.rooms enable row level security;
alter table nu_campus.messages enable row level security;
alter table nu_campus.access_key enable row level security;
create function nu_campus.dispatch(actor uuid, action text, args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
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
 if action='logout' then update nu_campus.players set seen=null where id=actor;delete from nu_campus.rooms where owner=actor;return 'true';end if;
 if action='create' then
  if coalesce(trim(args->>'name'),'')='' then raise invalid_parameter_value;end if;
  insert into nu_campus.rooms(owner,name) values(actor,left(trim(args->>'name'),60)) on conflict(owner) do update set id=gen_random_uuid(),name=excluded.name,link='',updated=now() returning * into r;
  return to_jsonb(r);
 elsif action='live' then
  update nu_campus.rooms set link=args->>'link',updated=now() where owner=actor and id=rid;
 elsif action='close' then delete from nu_campus.rooms where owner=actor and id=rid;
 elsif action='state' then
  update nu_campus.players set seen=now() where id=actor and seen is not null and seen<now()-interval '8 seconds';
  update nu_campus.rooms set updated=now() where id=rid and owner=actor and updated<now()-interval '12 seconds';
  return jsonb_build_object(
   'people',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name)) from nu_campus.players where id<>actor and avatar is not null and seen>now()-interval '35 seconds'),'[]'),
   'rooms',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'owner',owner,'tutor',p.name,'link',link)) from nu_campus.rooms a join nu_campus.players p on p.id=a.owner where updated>now()-interval '75 seconds'),'[]'),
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
revoke all on function nu_campus.dispatch from public,authenticated;
grant usage on schema nu_campus to anon;
grant execute on function nu_campus.dispatch to anon;
create function public.nu_campus_api(actor uuid,action text,args jsonb) returns jsonb language sql security invoker set search_path='' as $$select nu_campus.dispatch(actor,action,args)$$;
revoke all on function public.nu_campus_api from public,authenticated;
grant execute on function public.nu_campus_api to anon;
