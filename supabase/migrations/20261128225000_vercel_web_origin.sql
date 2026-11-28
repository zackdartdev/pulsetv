update public.pulse_bytepass_signatures
set allowed_origins = array_append(allowed_origins, 'pulsetv-web.vercel.app')
where id = 'ZBP-300-EA0202DC'
  and is_active
  and not ('pulsetv-web.vercel.app' = any(allowed_origins));
