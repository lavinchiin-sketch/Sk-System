-- Initial office-issued accounts. Only password verifiers are stored here.
INSERT INTO sk_app.users (full_name,email,password,role,must_change_password) VALUES ('Lucero Admin','admin@sk-lucero.invalid','$2a$11$R2IhBmdyCHWjNvvygYe/kemWRD9W/bwG2nWFiNAOGtXz49IzJD8Iu','super_admin',true);
INSERT INTO sk_app.users (full_name,email,password,role,must_change_password) VALUES ('Lucero SK Member','sk@sk-lucero.invalid','$2a$11$WzOWnr64UxtSpW338ylt..08AZ9uy4MO2FKWCJZcTNE/NprE.23tS','sk_official',true);
INSERT INTO sk_app.users (full_name,email,password,role,must_change_password) VALUES ('Lucero Youth Member','youth@sk-lucero.invalid','$2a$11$dC1LH.Q44sG/5DoNb5u3w.XbEolBwmRBrUzCjtpWH/NWAIomGM.Im','youth',true);
INSERT INTO sk_app.sk_official (user_id,position) SELECT user_id,'SK Member' FROM sk_app.users WHERE email='sk@sk-lucero.invalid';
INSERT INTO sk_app.youth_profile (user_id,full_name,email) SELECT user_id,full_name,email FROM sk_app.users WHERE email='youth@sk-lucero.invalid';
