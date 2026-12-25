-- Data as it exists before the portal migration, to prove it survives.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a0', 'admin@test.invalid', '{"full_name":"Admin"}'),
  ('00000000-0000-0000-0000-0000000000b1', 's1@test.invalid', '{"full_name":"S1"}'),
  ('00000000-0000-0000-0000-0000000000b2', 's2@test.invalid', '{"full_name":"S2"}');
update public.profiles set role = 'admin' where email = 'admin@test.invalid';
insert into public.classes (id, name, level) values
  ('00000000-0000-0000-0000-0000000000c1', 'N4', 'N4'),
  ('00000000-0000-0000-0000-0000000000c2', 'N5', 'N5');
update public.profiles set class_id = '00000000-0000-0000-0000-0000000000c1' where email = 's1@test.invalid';
insert into public.questions (id, lesson, session, skill, kind, prompt, choices, correct_index, source) values
  ('00000000-0000-0000-0000-0000000000d1', 26, 1, 'grammar', 'choice', 'q', array['a', 'b'], 0, 'manual');
insert into public.assignments (id, title, lesson, due_at, published_at) values
  ('00000000-0000-0000-0000-0000000000e1', 'old', 26, now(), now());
insert into public.assignment_targets (assignment_id, class_id) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000c1');
insert into public.attempts (assignment_id, student_id, answers, results, score, max_score) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000b1', '{}', '[]', 1, 1);
