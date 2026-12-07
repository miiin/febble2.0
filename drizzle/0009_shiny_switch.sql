-- pick_issues, pick_items 는 코드에서 뺐지만, 배포 전 운영 코드가 읽고 있어 여기서 지우지 않는다. 배포 뒤 별도 마이그레이션으로 지운다.
ALTER TABLE "shows" ADD COLUMN "pick_comment" text;
