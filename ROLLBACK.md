# 되돌리는 방법

보고서 배치(3안, 빌드 v288)를 배포하기 직전 상태는 **커밋 `59c4f65`(빌드 v287)** 입니다.
아래로 갈수록 확실하지만 손이 더 갑니다.

## 1. 화면만 예전으로 — 재배포 없이 바로
주소 뒤에 `?layout=old`를 붙여 엽니다. 이 브라우저에 기억되며, `?layout=new`를 붙이면 새 배치로 돌아옵니다.
다른 사람 화면에는 영향이 없습니다. 재무·3D 자료 수정은 그대로 유지됩니다.

## 2. 모두에게 예전 화면으로 — Vercel에서
Vercel 프로젝트 → Deployments → 커밋 `59c4f65`(또는 v288 바로 앞의) 배포 → **Instant Rollback**.

## 3. 코드까지 되돌리기 — git
v288 변경은 커밋 하나로 묶여 있습니다. 그 커밋만 취소하면 매일 쌓이는 자료 갱신은 남습니다.

```
git log --oneline --grep="v288"     # 커밋 번호 확인
git revert <커밋 번호>
git push origin HEAD:main
```

되돌린 뒤에는 `assets/app.js`의 `BUILD`와 `index.html`의 `?v=`를 **289 이상**의 같은 번호로 올려야
브라우저가 예전 파일을 새로 받습니다(`node scripts/check-build.js`로 확인).
