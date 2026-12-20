import {generateKeyPairSync} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const backendRoot=process.cwd();
const frontendCrypto=resolve(backendRoot,'../hfut-quiz_cf/src/utils/privateBankCrypto.js');
const backendPrivateBanks=resolve(backendRoot,'src/private-banks.js');
const isOfflineSigning=process.argv.includes('--offline-signing');

const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const privateDer=privateKey.export({type:'pkcs8',format:'der'});
const publicJwk=publicKey.export({format:'jwk'});
const pinnedPublicKey={
  kty:'EC',
  crv:'P-256',
  x:publicJwk.x,
  y:publicJwk.y,
  ext:true
};

if(isOfflineSigning){
  const privateKeyFile=resolve(backendRoot,'private-bank-offline-signing-key.txt');
  const source=await readFile(frontendCrypto,'utf8');
  const block=/const PINNED_OFFLINE_SIGNING_PUBLIC_KEY\s*=\s*(?:null|Object\.freeze\(\{[\s\S]*?\}\));/;
  if(!block.test(source))throw new Error('找不到前端离线签名公钥位置，未修改任何文件');
  const updated=source.replace(block,'const PINNED_OFFLINE_SIGNING_PUBLIC_KEY = Object.freeze('+JSON.stringify(pinnedPublicKey,null,2)+');');
  await writeFile(frontendCrypto,updated,'utf8');
  await writeFile(privateKeyFile,privateDer.toString('base64')+'\n',{encoding:'utf8',mode:0o600});
  console.log('已生成新的 P-256 离线租约 ECDSA 签名密钥对。');
  console.log('前端钉扎公钥已更新：'+frontendCrypto);
  console.log('私钥已写入（已加入 .gitignore）：'+privateKeyFile);
  console.log('');
  console.log('请先在 hfut-backend 目录执行（零停机向后兼容，可先配置 Secret 再发前端）：');
  console.log('  cat private-bank-offline-signing-key.txt | npx wrangler secret put QBANK_PRIVATE_BANK_OFFLINE_SIGNING_PRIVATE_KEY');
  console.log('密钥配置成功并完成部署后，立即删除私钥文件：');
  console.log('  rm -f private-bank-offline-signing-key.txt');
  console.log('不要把私钥文件、终端输出或任何私钥内容提交到 Git。');
}else{
  const privateKeyFile=resolve(backendRoot,'private-bank-ecdh-private-key.txt');
  const source=await readFile(frontendCrypto,'utf8');
  const block=/const SERVER_PUBLIC_KEY = Object\.freeze\(\{[\s\S]*?\}\);/;
  if(!block.test(source))throw new Error('找不到前端服务端公钥位置，未修改任何文件');
  const updated=source.replace(block,'const SERVER_PUBLIC_KEY = Object.freeze('+JSON.stringify(pinnedPublicKey,null,2)+');');
  const backendSource=await readFile(backendPrivateBanks,'utf8');
  const backendBlock=/const SERVER_ECDH_PUBLIC_KEY=Object\.freeze\(\{[\s\S]*?\}\);/;
  if(!backendBlock.test(backendSource))throw new Error('找不到后端 SERVER_ECDH_PUBLIC_KEY 位置，未修改任何文件');
  const updatedBackend=backendSource.replace(backendBlock,'const SERVER_ECDH_PUBLIC_KEY=Object.freeze('+JSON.stringify(pinnedPublicKey,null,2)+');');
  await writeFile(frontendCrypto,updated,'utf8');
  await writeFile(backendPrivateBanks,updatedBackend,'utf8');
  await writeFile(privateKeyFile,privateDer.toString('base64')+'\n',{encoding:'utf8',mode:0o600});
  console.log('已生成新的 P-256 服务端密钥对。');
  console.log('前端公钥已更新：'+frontendCrypto);
  console.log('后端公钥已更新：'+backendPrivateBanks);
  console.log('私钥已写入（已加入 .gitignore）：'+privateKeyFile);
  console.log('');
  console.log('请先提交前后端公钥变更，然后在 hfut-backend 目录执行：');
  console.log('  cat private-bank-ecdh-private-key.txt | npx wrangler secret put QBANK_PRIVATE_BANK_ECDH_PRIVATE_KEY');
  console.log('密钥配置成功并完成部署后，立即删除私钥文件：');
  console.log('  rm -f private-bank-ecdh-private-key.txt');
  console.log('不要把私钥文件、终端输出或任何私钥内容提交到 Git。');
}
