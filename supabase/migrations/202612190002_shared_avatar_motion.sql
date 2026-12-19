create table nu_campus.presence (
 zone text not null, player uuid not null references nu_campus.players(id), tab uuid not null,
 pose jsonb not null, touched timestamptz not null default now(), primary key(zone,player));
alter table nu_campus.presence enable row level security;
create index presence_time on nu_campus.presence(touched);
create function nu_campus.motion(actor uuid,action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare z text:=args->>'zone'; t uuid:=(args->>'tab')::uuid; s jsonb:=args->'pose'; taken boolean:=false;
begin
 if not exists(select 1 from nu_campus.access_key where digest=sha256(convert_to(current_setting('request.headers',true)::jsonb->>'x-campus-key','UTF8'))) then raise insufficient_privilege; end if;
 if action='leave' then delete from nu_campus.presence where player=actor and zone=z and tab=t;return '{}';end if;
 if z not in ('hall','plaza') and not exists(select 1 from nu_campus.rooms where id::text=z and updated>now()-interval '75 seconds') then raise invalid_parameter_value;end if;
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
revoke all on function nu_campus.motion from public,authenticated;
grant execute on function nu_campus.motion to anon;
create function public.nu_motion(actor uuid,action text,args jsonb) returns jsonb language sql security invoker set search_path='' as $$select nu_campus.motion(actor,action,args)$$;
revoke all on function public.nu_motion from public,authenticated;
grant execute on function public.nu_motion to anon;
