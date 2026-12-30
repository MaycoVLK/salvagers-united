-- « M'y guider » depuis le site : le point choisi sur la Map part vers l'overlay du même joueur par un canal privé.
-- Seul le joueur connecté peut lire et écrire sur SON canal (cu-go-<son identifiant>). Rien n'est enregistré.
-- Peut être relancé sans risque.
drop policy if exists cu_go_read on realtime.messages;
create policy cu_go_read on realtime.messages for select to authenticated
  using (extension = 'broadcast' and (select realtime.topic()) = 'cu-go-' || (select auth.uid())::text);

drop policy if exists cu_go_send on realtime.messages;
create policy cu_go_send on realtime.messages for insert to authenticated
  with check (extension = 'broadcast' and (select realtime.topic()) = 'cu-go-' || (select auth.uid())::text);
