create function public.race(room uuid, finish boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if finish then
 update public.duels set winner=auth.uid() where id=room and auth.uid() in (host,guest) and guest is not null and winner is null;
 else
 update public.duels set guest=auth.uid() where id=room and guest is null and host<>auth.uid();
 end if;
 if not found then raise exception 'Room unavailable'; end if;
end; $$;
revoke execute on function public.race(uuid,boolean) from public,anon;
grant execute on function public.race(uuid,boolean) to authenticated;