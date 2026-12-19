create table nu_campus.friendships (
 sender uuid not null references nu_campus.players on delete cascade,
 recipient uuid not null references nu_campus.players on delete cascade,
 accepted boolean not null default false,
 check(sender<>recipient)
);
create unique index friendship_pair on nu_campus.friendships(least(sender,recipient),greatest(sender,recipient));
create index friendship_sender on nu_campus.friendships(sender);
create index friendship_recipient on nu_campus.friendships(recipient);
alter table nu_campus.friendships enable row level security;
revoke all on nu_campus.friendships from public,anon,authenticated;

create function nu_campus.friends(actor uuid,action text,args jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 op text := args->>'op';
 peer uuid;
begin
 if not exists(select from nu_campus.access_key
   where digest=sha256(convert_to(current_setting('request.headers',true)::jsonb->>'x-campus-key','UTF8')))
 then raise insufficient_privilege; end if;
 if action is distinct from 'friends' or op is null or actor is null then raise invalid_parameter_value; end if;
 if op <> 'list' then
  peer := (args->>'peer')::uuid;
  if peer is null or peer=actor then raise invalid_parameter_value; end if;
  if op='request' then
   insert into nu_campus.friendships(sender,recipient) values(actor,peer) on conflict do nothing;
  else
   if op='accept' then
    update nu_campus.friendships set accepted=true where recipient=actor and sender=peer and not accepted;
   elsif op='decline' then
    delete from nu_campus.friendships where recipient=actor and sender=peer and not accepted;
   elsif op='cancel' then
    delete from nu_campus.friendships where sender=actor and recipient=peer and not accepted;
   elsif op='remove' then
    delete from nu_campus.friendships where accepted and
     ((sender=actor and recipient=peer) or (recipient=actor and sender=peer));
   else raise invalid_parameter_value;
   end if;
   if not found then raise invalid_parameter_value; end if;
  end if;
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,
  'status',case when f.accepted then 'friend' when f.sender=actor then 'outgoing' else 'incoming' end)
  order by p.name,p.id)
  from nu_campus.friendships f join nu_campus.players p on p.id=case when f.sender=actor then f.recipient else f.sender end
  where f.sender=actor or f.recipient=actor),'[]'::jsonb);
end $$;

revoke all on function nu_campus.friends from public,anon,authenticated;
grant execute on function nu_campus.friends to anon;
create function public.nu_friends(actor uuid,action text,args jsonb) returns jsonb
language sql security invoker set search_path='' as $$select nu_campus.friends(actor,action,args)$$;
revoke all on function public.nu_friends from public,anon,authenticated;
grant execute on function public.nu_friends to anon;

-- Guest logout retires this identity permanently.
create function nu_campus.clear_guest_links() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 delete from nu_campus.friendships where sender=new.id or recipient=new.id;
 return new;
end $$;
revoke all on function nu_campus.clear_guest_links() from public,anon,authenticated;
create trigger clear_guest_links after update of seen on nu_campus.players
for each row when (new.seen is null) execute function nu_campus.clear_guest_links();
