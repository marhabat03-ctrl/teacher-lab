-- Files are uploaded straight from the browser to storage; allow up to 50 MB (Supabase Free plan maximum).
update storage.buckets set file_size_limit = 52428800 where id = 'teacher-lab-files';
