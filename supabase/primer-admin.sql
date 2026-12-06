-- Convierte una cuenta existente en ADMINISTRADOR (puede crear, eliminar y cambiar contraseñas de usuarios).
-- Ejecutar UNA vez en Supabase → SQL Editor, cambiando el correo. Después esa persona debe cerrar sesión y volver a entrar.
-- El rol vive en app_metadata, que un usuario NO puede modificar por sí mismo (a diferencia de user_metadata).
update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"rol": "admin"}'::jsonb
 where email = 'USUARIO@spacefitgym.cr';
