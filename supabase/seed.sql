-- Optional sample data. All people are invented.

insert into public.jobs
  (id, title, department, location, description, required_skills, salary_min, salary_max, status, screening_questions)
values
  ('00000000-0000-4000-8000-000000000001', 'Senior Frontend Engineer', 'Engineering', 'Remote',
   'Build the web product with a small, senior team.',
   '{React,TypeScript,CSS,Testing}', 90000, 120000, 'active',
   '["Which interface are you most proud of, and why?"]'),
  ('00000000-0000-4000-8000-000000000002', 'Data Analyst', 'Analytics', 'Jeddah',
   'Turn product and revenue data into decisions.',
   '{SQL,Python,Dashboards,Statistics}', 60000, 80000, 'active', '[]'),
  ('00000000-0000-4000-8000-000000000003', 'DevOps Engineer', 'Infrastructure', 'Riyadh',
   'Own the cloud infrastructure and deployment pipelines.',
   '{AWS,Kubernetes,Terraform,Linux}', 95000, 125000, 'draft', '[]');

insert into public.candidates (job_id, full_name, email, phone, stage, skills, tags) values
  ('00000000-0000-4000-8000-000000000001', 'Alex Chen', 'alex.chen@example.com', '+1 202 555 0100', 'interview', '{React,TypeScript,CSS,Testing}', '{"5 yrs exp"}'),
  ('00000000-0000-4000-8000-000000000001', 'Priya Raman', 'priya.raman@example.com', '+1 202 555 0101', 'screening', '{React,CSS,Testing}', '{"6 yrs exp"}'),
  ('00000000-0000-4000-8000-000000000001', 'Omar Haddad', 'omar.haddad@example.com', '+1 202 555 0102', 'applied', '{React,Git}', '{"3 yrs exp"}'),
  ('00000000-0000-4000-8000-000000000002', 'Sara Okonkwo', 'sara.okonkwo@example.com', '+1 202 555 0103', 'applied', '{SQL,Python}', '{"2 yrs exp"}'),
  ('00000000-0000-4000-8000-000000000002', 'David Kim', 'david.kim@example.com', '+1 202 555 0104', 'offer', '{SQL,Python,Dashboards,Statistics}', '{"7 yrs exp"}'),
  ('00000000-0000-4000-8000-000000000002', 'Elena Rossi', 'elena.rossi@example.com', '+1 202 555 0105', 'rejected', '{Agile}', '{"4 yrs exp"}');
