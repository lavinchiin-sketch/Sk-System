-- Initial office-issued accounts. Only password verifiers are stored here.
INSERT INTO sk_app.users (full_name,email,password,role,must_change_password) VALUES ('Lucero Admin','admin@sk-lucero.invalid','$2a$11$D/5xKTsXAgOOxpCMBaarz.OA6hOsQyUq0zcQadGKI5Vh3s3NJVLre','super_admin',true);
INSERT INTO sk_app.users (full_name,email,password,role,must_change_password) VALUES ('Lucero SK Member','sk@sk-lucero.invalid','$2a$11$Izra5RTKHhz9LETmfzY1BuJZeYKbYyJSUzoGONbXxXMBpCa97RFSa','sk_official',true);
INSERT INTO sk_app.users (full_name,email,password,role,must_change_password) VALUES ('Lucero Youth Member','youth@sk-lucero.invalid','$2a$11$ccfUxnHIaTfy7dd6yRpc6u7wm2QvieacF2vx0Li5U2s7d3ldlEJ.e','youth',true);
INSERT INTO sk_app.sk_official (user_id,position) SELECT user_id,'SK Member' FROM sk_app.users WHERE email='sk@sk-lucero.invalid';
INSERT INTO sk_app.youth_profile (user_id,full_name,email) SELECT user_id,full_name,email FROM sk_app.users WHERE email='youth@sk-lucero.invalid';
