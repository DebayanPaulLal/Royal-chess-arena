create table if not exists rca_rooms(code text primary key,white text,black text,host text,pref text,base int,inc int,
 moves text[] default '{}',w int,b int,ts timestamptz,result text,offer text,rematch text,wseen timestamptz,bseen timestamptz,ver int default 0);
alter table rca_rooms add column if not exists undo text;
alter table rca_rooms enable row level security; -- no policies: access only through rca()
create or replace function rca(c text,t text,k text,a jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=public as $$
declare r rca_rooms; me text; turn text; el int; n int; changed boolean:=true;
begin
 if k='create' then
  if (a->>'base')::int not between 60000 and 10800000 or (a->>'inc')::int not between 0 and 180000 then raise exception 'Invalid time control'; end if;
  loop
   r.code:=upper(substr(md5(random()::text),1,6));
   insert into rca_rooms(code,host,pref,base,inc,w,b,white,black) values(r.code,t,a->>'color',(a->>'base')::int,(a->>'inc')::int,(a->>'base')::int,(a->>'base')::int,
    case when a->>'color'='w' then t end,case when a->>'color'='b' then t end) on conflict do nothing;
   exit when found;
  end loop;
  c:=r.code;
 end if;
 select * into r from rca_rooms where code=c for update;
 if not found then raise exception 'Room not found'; end if;
 if k='join' and t<>r.host and (r.white is null or r.black is null) then
  if r.pref='r' then if random()<0.5 then r.white:=r.host; r.black:=t; else r.black:=r.host; r.white:=t; end if;
  elsif r.white is null then r.white:=t; else r.black:=t; end if;
 elsif k<>'join' then changed:=false;
 end if;
 me:=case when t=r.white then 'w' when t=r.black then 'b' end;
 if me is null and t<>r.host then raise exception 'Room is full'; end if;
 if me='w' then r.wseen:=now(); elsif me='b' then r.bseen:=now(); end if;
 n:=cardinality(r.moves); turn:=case when n%2=0 then 'w' else 'b' end;
 el:=least(coalesce(extract(epoch from now()-r.ts)*1000,0),2000000000)::int;
 if r.result is null and el>=(case turn when 'w' then r.w else r.b end) then
  r.result:=(case turn when 'w' then 'b' else 'w' end)||' timeout';
  if turn='w' then r.w:=0; else r.b:=0; end if; changed:=true;
 elsif r.white is not null and r.black is not null and me is not null then
  if r.result is null then
   if k='move' and me=turn and (a->>'ply')::int=n and a->>'uci' ~ '^[a-h][1-8][a-h][1-8][qrbn]?$' then
    if me='w' then r.w:=r.w-el+r.inc; else r.b:=r.b-el+r.inc; end if;
    r.moves:=r.moves||(a->>'uci'); r.ts:=now(); r.offer:=null; r.undo:=case when r.undo='x' then 'x' end; el:=0; changed:=true;
   elsif k='undo' and n>0 and r.undo is distinct from 'x' then r.undo:=me; changed:=true;
   elsif k='undo_decline' and r.undo in ('w','b') then r.undo:=null; changed:=true;
   elsif k='undo_accept' and r.undo in ('w','b') and r.undo<>me and n>0 and (a->>'ply')::int=n then
    if turn='w' then r.w:=r.w-el; r.b:=greatest(r.b-r.inc,1000); else r.b:=r.b-el; r.w:=greatest(r.w-r.inc,1000); end if;
    r.moves:=r.moves[1:n-1]; r.ts:=case when n>1 then now() end; r.undo:='x'; r.offer:=null; el:=0; changed:=true;
   elsif k='resign' then r.result:=(case me when 'w' then 'b' else 'w' end)||' resignation'; changed:=true;
   elsif k='offer' then r.offer:=me; changed:=true;
   elsif k='accept' and r.offer<>me then r.result:='d agreement'; changed:=true;
   elsif k='decline' then r.offer:=null; changed:=true;
   elsif k='end' and a->>'result' ~ '^(w checkmate|b checkmate|d (stalemate|insufficient material|repetition|fifty-move rule))$' then r.result:=a->>'result'; changed:=true;
   end if;
   if r.result is not null and el>0 then if turn='w' then r.w:=r.w-el; else r.b:=r.b-el; end if; end if;
  elsif k='rematch' then
   changed:=true;
   if r.rematch is null or r.rematch=me then r.rematch:=me;
   else r.moves:='{}'; r.w:=r.base; r.b:=r.base; r.ts:=null; r.result:=null; r.offer:=null; r.rematch:=null; r.undo:=null; end if;
  end if;
 end if;
 if changed then r.ver:=r.ver+1; end if;
 update rca_rooms set (white,black,moves,w,b,ts,result,offer,rematch,wseen,bseen,ver,undo)=(r.white,r.black,r.moves,r.w,r.b,r.ts,r.result,r.offer,r.rematch,r.wseen,r.bseen,r.ver,r.undo) where code=c;
 el:=case when r.result is null and r.ts is not null then (extract(epoch from now()-r.ts)*1000)::int else 0 end;
 if cardinality(r.moves)%2=0 then r.w:=r.w-el; else r.b:=r.b-el; end if;
 return jsonb_build_object('code',c,'you',coalesce(me,nullif(r.pref,'r')),'ready',r.white is not null and r.black is not null,'base',r.base,'inc',r.inc,'moves',r.moves,
  'w',greatest(r.w,0),'b',greatest(r.b,0),'result',r.result,'offer',r.offer,'undo',r.undo,'rematch',r.rematch,'ver',r.ver,
  'away',coalesce((case me when 'w' then r.bseen else r.wseen end)<now()-interval '8 seconds',false));
end $$;
grant execute on function rca(text,text,text,jsonb) to anon;

-- v2.0: keep finished games for review
create table if not exists rca_games(id bigserial primary key,code text,white text,black text,moves text[],result text,at timestamptz default now());
alter table rca_games enable row level security;
create or replace function rca_save() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into rca_games(code,white,black,moves,result) values(new.code,new.white,new.black,new.moves,new.result); return new; end $$;
drop trigger if exists rca_save_t on rca_rooms;
create trigger rca_save_t after update on rca_rooms for each row when (old.result is null and new.result is not null and cardinality(new.moves)>0) execute function rca_save();
insert into rca_games(code,white,black,moves,result,at) select code,white,black,moves,coalesce(result,'unfinished'),coalesce(ts,now()) from rca_rooms r
 where cardinality(moves)>0 and not exists(select 1 from rca_games g where g.code=r.code);
create or replace function rca_history(t text) returns jsonb language sql security definer set search_path=public as $$
 select coalesce(jsonb_agg(jsonb_build_object('moves',moves,'result',result,'you',case when white=t then 'w' else 'b' end,'at',at) order by at desc),'[]')
 from (select * from rca_games where white=t or black=t order by at desc limit 30) x $$;
grant execute on function rca_history(text) to anon;
