const assert=require('node:assert/strict')
const {SignJWT,generateKeyPair}=require('jose')
process.env.NU_CLIENT_ID='test-client'
const {begin,verify,tenant,issuer}=require('./nu-auth.cjs')
;(async()=>{
 const {privateKey,publicKey}=await generateKeyPair('RS256')
 const auth=await begin('test-state')
 const params=new URL(auth.url).searchParams
 assert.equal(params.get('scope'),'openid profile email')
 assert.equal(params.get('code_challenge_method'),'S256')
 const base={iss:issuer,aud:'test-client',nonce:auth.nonce,oid:'stable-id',sub:'test',tid:tenant,preferred_username:'test@nu.ac.th',exp:Math.floor(Date.now()/1000)+300}
 const sign=opts=>new SignJWT({...base,...opts}).setIssuedAt().setProtectedHeader({alg:'RS256'}).sign(privateKey)
 const check=async opts=>verify(await sign(opts),auth.nonce,publicKey)
 assert.equal((await check({})).uid,'stable-id')
 for(const opts of [{tid:'other'},{iss:'other'},{aud:'other'},{exp:1},{nonce:'wrong'}])await assert.rejects(check(opts))
 for(const opts of [{preferred_username:'test@nu.ac.th.example'},{preferred_username:'foo@example.com',email:'test@nu.ac.th'},{acct:1}])assert.equal(await check(opts),null)
 await assert.rejects(verify(await sign({}),auth.nonce,(await generateKeyPair('RS256')).publicKey))
 console.log('PASS scope, PKCE, signature, issuer, tenant, audience, nonce, expiry, account domain and guest flag')
})()
