-- Issued practice logins. Existing accounts and passwords are preserved.
CREATE TEMP TABLE issued_members (member_no integer, email text, full_name text, role text, verifier text) ON COMMIT DROP;
INSERT INTO issued_members VALUES
  (2, 'sk02@sk-lucero.invalid', 'Practice SK Member 02', 'sk_official', '$2a$11$tbWb67sI/IN1nwKMfD8uSOrboaw8OpkzkFk5oy0qDd7QNNQUR71Q2'),
  (3, 'sk03@sk-lucero.invalid', 'Practice SK Member 03', 'sk_official', '$2a$11$Xdv2y.UzHmryn9vvIqndh.wEI2S6HTRAKdJvbA5b2rycspyjVuaGO'),
  (4, 'sk04@sk-lucero.invalid', 'Practice SK Member 04', 'sk_official', '$2a$11$ESOXF.ABJz9YImoi/uevhOv14In3nRdBQQIjx4b7WHkPPF1P189Za'),
  (5, 'sk05@sk-lucero.invalid', 'Practice SK Member 05', 'sk_official', '$2a$11$ZacDMFrh6nHC5/Y6zVyhje1sALRw/O6xxjhkcjy.xkYUkaXw53QHm'),
  (6, 'sk06@sk-lucero.invalid', 'Practice SK Member 06', 'sk_official', '$2a$11$9KZxEj/KdSSaH4.nq/Gst.jzRzqPiwrEwnxqvGyjDiY/YTgO0LUWy'),
  (7, 'sk07@sk-lucero.invalid', 'Practice SK Member 07', 'sk_official', '$2a$11$/SBetHurxK3ZfPGvbNBdt.oe8eiP8xgBizKVlQzuChs.HLDR6RlMS'),
  (8, 'sk08@sk-lucero.invalid', 'Practice SK Member 08', 'sk_official', '$2a$11$gwPTKIQ2wiaJaN3xH1jyUuuf.KkoAtffOXbpNqsUGGT4g5Nf/32s.'),
  (9, 'sk09@sk-lucero.invalid', 'Practice SK Member 09', 'sk_official', '$2a$11$bTeJBoVy7SUTJbdGJb0hqOuqL0iOMk5AG9VtLow1zRRSimVl3aDhS'),
  (10, 'sk10@sk-lucero.invalid', 'Practice SK Member 10', 'sk_official', '$2a$11$1qANBfzMk8LadDg1grQ/yeOkkjFPzoZtnEPuntCLVVrk9jZLemD/m'),
  (2, 'youth02@sk-lucero.invalid', 'Practice Youth Member 02', 'youth', '$2a$11$FouLsQbT9hz5tymvJ5a47ekERjoNbmqAsQJEwCBrA7nXXIJw22qWy'),
  (3, 'youth03@sk-lucero.invalid', 'Practice Youth Member 03', 'youth', '$2a$11$ypqraxSmfjw15Kgwsqzseu.2yRp4NxasU9Z7SsR606Oal.eYPBGWO'),
  (4, 'youth04@sk-lucero.invalid', 'Practice Youth Member 04', 'youth', '$2a$11$hpfcX1BAzOoech2WhrmC/OabUIuaXJIZ1uu9zyT63z27rvVMYfIGi'),
  (5, 'youth05@sk-lucero.invalid', 'Practice Youth Member 05', 'youth', '$2a$11$fKhD1XLGbeWTWrZih.G5aOY17rUMrzKwwgSzdrfb.yPOgvAvNoeCe'),
  (6, 'youth06@sk-lucero.invalid', 'Practice Youth Member 06', 'youth', '$2a$11$5bw/cdsnDwLTNzouQCAt3u7E6tBZvhIgx51GCoKfAsnp1zhx0MFku'),
  (7, 'youth07@sk-lucero.invalid', 'Practice Youth Member 07', 'youth', '$2a$11$IEv3BVDYmqU6l9O.Nm.YjOqobpE9XcO9n2zt6RcX2jKU6Dd/H0xe2'),
  (8, 'youth08@sk-lucero.invalid', 'Practice Youth Member 08', 'youth', '$2a$11$sX1UF5n1jqg5LLefhUMZ9eMXryMO5lEYgITSytapJwu/AMzaZvX6e'),
  (9, 'youth09@sk-lucero.invalid', 'Practice Youth Member 09', 'youth', '$2a$11$ZqwA04s7t0rmzQ.VkVqfk.699TZ0JRkCPAmzRMLMlX0czQ1kbsJeC'),
  (10, 'youth10@sk-lucero.invalid', 'Practice Youth Member 10', 'youth', '$2a$11$8x39QkpSEm51bILt/DWsL.fC8dJATmlFpAboQUV9GgJKUlzmpiNuW'),
  (11, 'youth11@sk-lucero.invalid', 'Practice Youth Member 11', 'youth', '$2a$11$7N19K/NTUCdVKO7afH1YK.rzNriil2Lubw9vOk8sKNgXqklpTNVne'),
  (12, 'youth12@sk-lucero.invalid', 'Practice Youth Member 12', 'youth', '$2a$11$FiZ7uObfNvIdOGMcTnWtz.YtCJFGpAc/iORdGru68SYZ2WVv/UA2a'),
  (13, 'youth13@sk-lucero.invalid', 'Practice Youth Member 13', 'youth', '$2a$11$1oQlkdDBtw/1vFKZ0p4h/e.szRVCVabeVUmnTzfWcUg727rXKR3ue'),
  (14, 'youth14@sk-lucero.invalid', 'Practice Youth Member 14', 'youth', '$2a$11$s6taNz3yU3BlJJTIl2m2IOfSGVwTC8sFi6AdHMJpkvvXxIH9VQ2Sy'),
  (15, 'youth15@sk-lucero.invalid', 'Practice Youth Member 15', 'youth', '$2a$11$3fliUoLUrxXJ7596Ys4uMerXT5kMpZSqg7ju/Gn4bNi4uxF0kNB3a'),
  (16, 'youth16@sk-lucero.invalid', 'Practice Youth Member 16', 'youth', '$2a$11$5wptbQRqWAeJGBdy9KeJ8uHLlOLmY5E/.KTjnICcnG4Aw83H/aHna'),
  (17, 'youth17@sk-lucero.invalid', 'Practice Youth Member 17', 'youth', '$2a$11$EYrUqNY/Qxf80lDo2ovQW.Q7ar3Xw0wq7CiEwRnG9.5NLtQIDZWQi'),
  (18, 'youth18@sk-lucero.invalid', 'Practice Youth Member 18', 'youth', '$2a$11$6VnuKOyPrfsxnGeCidsrbuAj4eHZiUST81p6KSNvOQbbUJOiGcWxW'),
  (19, 'youth19@sk-lucero.invalid', 'Practice Youth Member 19', 'youth', '$2a$11$T0oVZwkHWn4yzWGDGQcGDe82aexLJ8qMAH9SXvoVx0unTpiMiMyJu'),
  (20, 'youth20@sk-lucero.invalid', 'Practice Youth Member 20', 'youth', '$2a$11$2DXqNcTzCTVhmcidrRfTjergR6bJrRmzLECsXXfhpkuG2N7PXWd5C'),
  (21, 'youth21@sk-lucero.invalid', 'Practice Youth Member 21', 'youth', '$2a$11$cADeWIPIgrJ.utijBcVYBe090HEsP9OySb1snGHy4BA9IJgaVdMMW'),
  (22, 'youth22@sk-lucero.invalid', 'Practice Youth Member 22', 'youth', '$2a$11$lpRrqmfXW26QBgLnDsVsreXg2Nuk.byrALoanugi7fDi/FBPAwjYS'),
  (23, 'youth23@sk-lucero.invalid', 'Practice Youth Member 23', 'youth', '$2a$11$InZQBw1k4bpkJ6j5bffz7.Wd3z6DUjEl6R3XsDtV34RmNdZ5dIgPC'),
  (24, 'youth24@sk-lucero.invalid', 'Practice Youth Member 24', 'youth', '$2a$11$4CLg501cTo4b3PSds.hPsu9RBTqpNLd4NadNDGzQ8VXmZyLk9WpNK'),
  (25, 'youth25@sk-lucero.invalid', 'Practice Youth Member 25', 'youth', '$2a$11$CEiGGdSE5NkbwUx5FhKgpuKEoM3iAQI/IGzs7q03YqjQlqUUvC8/G'),
  (26, 'youth26@sk-lucero.invalid', 'Practice Youth Member 26', 'youth', '$2a$11$3sw6HzkT7WIX4YokL7B6degT7N63XxU96CmHYC9GSCnbswKzjzVN2'),
  (27, 'youth27@sk-lucero.invalid', 'Practice Youth Member 27', 'youth', '$2a$11$VyH4wMFUYzhHYVcYBl5NBehHeo6msOnzSTnfYZKzj.//ka1KKtiUa'),
  (28, 'youth28@sk-lucero.invalid', 'Practice Youth Member 28', 'youth', '$2a$11$DEDJMawfl3t6oSVR6XyzP.wSnixhZlpkbndWoQIVIkehOvvL5Lfru'),
  (29, 'youth29@sk-lucero.invalid', 'Practice Youth Member 29', 'youth', '$2a$11$1Xy21wp6RhGs47QNvz7h1e6rG1sQh18NdEdHDEr1CFyFBLGkPC98C'),
  (30, 'youth30@sk-lucero.invalid', 'Practice Youth Member 30', 'youth', '$2a$11$9a7xtqKUwaIAenL5H6lMV.usLYcglD5tLvUvalZtnvfsWYObIRQOi'),
  (31, 'youth31@sk-lucero.invalid', 'Practice Youth Member 31', 'youth', '$2a$11$4OT.KkN92jydToIbqOVFX.nZveRsviua0LUqMxny8p2Wzt1mqYbHi'),
  (32, 'youth32@sk-lucero.invalid', 'Practice Youth Member 32', 'youth', '$2a$11$wmH3JUXy9w3dZ97NhFm1QeLyoYVBJVazdEUVSVUAu2Vr83dDdAYRm'),
  (33, 'youth33@sk-lucero.invalid', 'Practice Youth Member 33', 'youth', '$2a$11$NcIYEz9ZVqy/t6hXNiddu.mO2RA3G.PnOlB16LJI4ckcz9wwbTx8e'),
  (34, 'youth34@sk-lucero.invalid', 'Practice Youth Member 34', 'youth', '$2a$11$sCbi8xdn6AwEVQJLNCOgc.ov5QFd3cyLnfP1qadvW0C.xEqcUlbCi'),
  (35, 'youth35@sk-lucero.invalid', 'Practice Youth Member 35', 'youth', '$2a$11$XbIPJ5vDjUj7lRts57xq2ur19KV2TnnldVSUnQva2iXUvgilITIuu'),
  (36, 'youth36@sk-lucero.invalid', 'Practice Youth Member 36', 'youth', '$2a$11$rWuzSg1Vj7nfHcFPH56M8.y0ewrIQTI8dBx/wLjDdJndLFuJJRnzC'),
  (37, 'youth37@sk-lucero.invalid', 'Practice Youth Member 37', 'youth', '$2a$11$3xFbN6y/i0oUOFnPs1imk..ayRMaNvyc8Dq7Bu90jHPQHrsxMJnS6'),
  (38, 'youth38@sk-lucero.invalid', 'Practice Youth Member 38', 'youth', '$2a$11$xe7XauwaEBqQHndmwr60iOcybWLq/9y9bvw9T.Cq5q.B1Tff4vPK2'),
  (39, 'youth39@sk-lucero.invalid', 'Practice Youth Member 39', 'youth', '$2a$11$b5XpVTXPwmWrPjHdwibpDeKhtia7SxDFFxdOMY0NuwiSjNPu2ESTW'),
  (40, 'youth40@sk-lucero.invalid', 'Practice Youth Member 40', 'youth', '$2a$11$JDO99aqXHZnPJDwf6z9GPuUFNpU7sIfbOYxBoDHu1MRQ8bzfBqvLu'),
  (41, 'youth41@sk-lucero.invalid', 'Practice Youth Member 41', 'youth', '$2a$11$PSXzifq1IM4J4mG/QYd8pOg.1dmfKqQaNlJTAI/MMa4i/L994jztS'),
  (42, 'youth42@sk-lucero.invalid', 'Practice Youth Member 42', 'youth', '$2a$11$3r0Lm4dhCSufafbpnIQmJeJBJlbcwL2E8fUfob9WjYpce.PBtqK1K'),
  (43, 'youth43@sk-lucero.invalid', 'Practice Youth Member 43', 'youth', '$2a$11$K0aheUOqtYC96WfBsOC1i.a3TT4VPttb0L43D/y/mQkQNKVKrOzO6'),
  (44, 'youth44@sk-lucero.invalid', 'Practice Youth Member 44', 'youth', '$2a$11$6jL4DCjWRSq.0z4qEc4dVONPdrsDxNKFj8V73ujMO9zy9e6Z31wB2'),
  (45, 'youth45@sk-lucero.invalid', 'Practice Youth Member 45', 'youth', '$2a$11$9IXxKQbCeyG4aQT.47cTC.Za5J2u0iGmTekQlTPTLNKpbzK9vSDWW'),
  (46, 'youth46@sk-lucero.invalid', 'Practice Youth Member 46', 'youth', '$2a$11$A6PWJWhpHXvC/xwxzoT02eRXdLe3q9dblNMEYSQtQbIuWvBJzVA16'),
  (47, 'youth47@sk-lucero.invalid', 'Practice Youth Member 47', 'youth', '$2a$11$ku0PGajHS.yIVQOfym0YCOSzt9jT2il8Wr9jNMuBPCE0dYRBSGidi'),
  (48, 'youth48@sk-lucero.invalid', 'Practice Youth Member 48', 'youth', '$2a$11$gjP6uDQ7..RYZtbG58VdiOk4/PJykqh2qW5eD0HpauKS9xWmQ.U2S'),
  (49, 'youth49@sk-lucero.invalid', 'Practice Youth Member 49', 'youth', '$2a$11$SLLfzv9bleo6Hw4AvBY9buRPtxwYQ30.Ej1yFUxLo/0VGRMFRSrpS'),
  (50, 'youth50@sk-lucero.invalid', 'Practice Youth Member 50', 'youth', '$2a$11$JWD5KcgLr2Ik4nECpYwrrugO1ZTuEQPG54Zt6xcKV7iua2RonBWZS');

SET LOCAL search_path TO sk_app, pg_temp;
INSERT INTO users (full_name,email,password,role,must_change_password)
SELECT full_name,email,verifier,role,true FROM issued_members;

INSERT INTO sk_official (user_id,position,committee)
SELECT u.user_id,'SK Member',(ARRAY['Education','Environment','Youth Engagement'])[(m.member_no-2)%3+1]
FROM issued_members m JOIN users u USING(email) WHERE m.role='sk_official';

INSERT INTO youth_profile (user_id,full_name,email,purok_sitio,youth_classification,educational_attainment)
SELECT u.user_id,m.full_name,m.email,'Practice zone ' || ((m.member_no-1)%5+1),
  (ARRAY['In-School Youth','Working Youth','Out-of-School Youth'])[(m.member_no-1)%3+1],
  (ARRAY['College','Vocational','High School'])[(m.member_no-1)%3+1]
FROM issued_members m JOIN users u USING(email) WHERE m.role='youth';

DO $$
DECLARE
  practice_term integer;
  staff_user integer;
  staff_profile integer;
  event_ids integer[] := '{}';
  event_key integer;
  prior_event integer;
  award integer;
  req integer;
  idx integer;
  member record;
BEGIN
  INSERT INTO sk_term (term_name,is_active) VALUES ('Practice activities',false) RETURNING term_id INTO practice_term;
  UPDATE sk_official o SET term_id=practice_term FROM users u JOIN issued_members m USING(email)
    WHERE o.user_id=u.user_id;
  FOR idx IN 1..3 LOOP
    SELECT u.user_id,o.official_id INTO STRICT staff_user,staff_profile FROM users u JOIN sk_official o USING(user_id)
      WHERE u.email='sk' || lpad((idx+1)::text,2,'0') || '@sk-lucero.invalid';
    INSERT INTO program_project(term_id,title,category,status,start_date,end_date,lead_official_id,target_beneficiaries)
      VALUES(practice_term,'Practice · ' || (ARRAY['Study support','Coastal stewardship','Youth participation'])[idx],
        (ARRAY['Education','Environment','Active Citizenship'])[idx],'ongoing',CURRENT_DATE,CURRENT_DATE+30,staff_profile,'Practice youth cohort');
    INSERT INTO event(term_id,title,description,category,venue,event_date,created_by)
      VALUES(practice_term,'Practice · ' || (ARRAY['Study circle','Shoreline cleanup','Youth assembly'])[idx],
        'Practice registration activity for SK Lucero accounts.',(ARRAY['Education','Environment','Leadership'])[idx],
        'Practice venue ' || idx,CURRENT_DATE+idx*7,staff_user) RETURNING event_id INTO event_key;
    event_ids := array_append(event_ids,event_key);
    INSERT INTO event_capacity VALUES(event_key,25);
  END LOOP;
  INSERT INTO event(term_id,title,category,status,event_date,created_by)
    VALUES(practice_term,'Practice · Member orientation','Education','completed',CURRENT_DATE-1,staff_user) RETURNING event_id INTO prior_event;
  INSERT INTO scholarship(term_id,name,requirements,slots,application_deadline)
    VALUES(practice_term,'Practice · Learning support','Practice application for workflow training.',12,CURRENT_DATE+21) RETURNING scholarship_id INTO award;

  FOR member IN
    SELECT y.youth_id,u.user_id,coalesce(m.member_no,1) AS member_no FROM youth_profile y JOIN users u USING(user_id)
      LEFT JOIN issued_members m ON m.email=u.email WHERE m.role='youth' OR u.email='youth@sk-lucero.invalid'
  LOOP
    event_key := event_ids[(member.member_no-1)%3+1];
    INSERT INTO event_registration(event_id,youth_id) VALUES(event_key,member.youth_id);
    INSERT INTO notifications(user_id,title,message,type,link)
      SELECT member.user_id,'Practice registration confirmed',title,'event','/events' FROM event WHERE event_id=event_key;
    IF member.member_no<=15 THEN
      INSERT INTO event_registration(event_id,youth_id,registered_at) VALUES(prior_event,member.youth_id,CURRENT_DATE-2);
      INSERT INTO event_attendance(event_id,youth_id,attended_at,remarks) VALUES(prior_event,member.youth_id,CURRENT_DATE-1,'Practice attendance');
    END IF;
    IF member.member_no<=12 THEN
      INSERT INTO scholarship_application(scholarship_id,youth_id,remarks)
        VALUES(award,member.youth_id,'Practice application');
    END IF;
    IF member.member_no<=18 THEN
      INSERT INTO document_request(youth_id,document_type,purpose,status)
        VALUES(member.youth_id,'SK Clearance','Practice request',(ARRAY['pending','processing','ready'])[(member.member_no-1)%3+1])
        RETURNING request_id INTO req;
      INSERT INTO document_request_history(request_id,status) VALUES(req,'pending');
      IF member.member_no%3 <> 1 THEN
        INSERT INTO document_request_history(request_id,status) VALUES(req,'processing');
      END IF;
      IF member.member_no%3 = 0 THEN
        INSERT INTO document_request_history(request_id,status) VALUES(req,'ready');
      END IF;
    END IF;
  END LOOP;
  IF (SELECT count(*) FROM event_registration WHERE event_id=ANY(event_ids)) <> 50 THEN
    RAISE EXCEPTION 'Practice cohort registration count must be 50';
  END IF;
END $$;
