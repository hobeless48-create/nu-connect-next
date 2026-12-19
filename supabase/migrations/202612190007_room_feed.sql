create table nu_campus.room_events(
 id bigint generated always as identity primary key,
 room uuid not null references nu_campus.rooms on delete cascade,
 sender uuid not null references nu_campus.players,
 kind text not null check(kind in ('chat','hand')), body text not null,
 created timestamptz default clock_timestamp()
);
create index room_event_cursor on nu_campus.room_events(room,id);
alter table nu_campus.room_events enable row level security;
revoke all on nu_campus.room_events from public,anon,authenticated;
create function public.nu_room_feed(actor uuid,action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 rid uuid:=(args->>'room')::uuid;
 owner_id uuid;
 op text:=args->>'kind';
begin
 if not exists(select from nu_campus.access_key where digest=sha256(convert_to(current_setting('request.headers',true)::jsonb->>'x-campus-key','UTF8'))) then raise insufficient_privilege;end if;
 select owner into owner_id from nu_campus.rooms where id=rid and updated>now()-interval '75 seconds';
 if not found or not nu_campus.allowed(actor,rid) then raise insufficient_privilege;end if;
 if op in ('chat','hand') then
  perform pg_advisory_xact_lock(hashtext(rid::text));
  if op='hand' and actor=owner_id then raise insufficient_privilege;end if;
  if op='chat' and coalesce(length(trim(args->>'text')),0) not between 1 and 300 then raise invalid_parameter_value;end if;
  if op='hand' and exists(select from nu_campus.room_events where room=rid and sender=actor and kind='hand' and created>now()-interval '5 seconds') then raise invalid_parameter_value;end if;
  delete from nu_campus.room_events where room=rid and created<now()-interval '1 minute';
  insert into nu_campus.room_events(room,sender,kind,body) values(rid,actor,op,case when op='hand' then '' else trim(args->>'text') end);
 end if;
 return coalesce((select jsonb_agg(row_data order by id) from (
  select e.id,jsonb_build_object('id',e.id,'name',p.name,'sender',sender,'kind',kind,'text',body) row_data
  from nu_campus.room_events e join nu_campus.players p on p.id=e.sender
  where room=rid and e.id>coalesce((args->>'after')::bigint,0) and created>now()-interval '12 seconds'
  and (kind='chat' or actor in (owner_id,sender)) order by e.id desc limit 40
 ) q),'[]');
end $$;
revoke all on function public.nu_room_feed from public,authenticated;
grant execute on function public.nu_room_feed to anon;
