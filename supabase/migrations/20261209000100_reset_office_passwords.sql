-- Resets the initial office accounts to new temporary passwords. Only bcrypt verifiers are stored; users must change on first login.
UPDATE sk_app.users SET password='$2a$11$D/5xKTsXAgOOxpCMBaarz.OA6hOsQyUq0zcQadGKI5Vh3s3NJVLre', must_change_password=true WHERE email='admin@sk-lucero.invalid';
UPDATE sk_app.users SET password='$2a$11$Izra5RTKHhz9LETmfzY1BuJZeYKbYyJSUzoGONbXxXMBpCa97RFSa', must_change_password=true WHERE email='sk@sk-lucero.invalid';
UPDATE sk_app.users SET password='$2a$11$ccfUxnHIaTfy7dd6yRpc6u7wm2QvieacF2vx0Li5U2s7d3ldlEJ.e', must_change_password=true WHERE email='youth@sk-lucero.invalid';
