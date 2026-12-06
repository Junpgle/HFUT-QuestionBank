import {generateKeyPairSync} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const backendRoot=process.cwd();
const frontendCrypto=resolve(backendRoot,'../hfut-quiz_cf/src/utils/privateBankCrypto.js');
const privateKeyFile=resolve(backendRoot,'private-bank-ecdh-private-key.txt');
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
const source=await readFile(frontendCrypto,'utf8');
const block=/const SERVER_PUBLIC_KEY = Object\.freeze\(\{[\s\S]*?\}\);/;
if(!block.test(source))throw new Error('找不到前端服务端公钥位置，未修改任何文件');
const updated=source.replace(block,'const SERVER_PUBLIC_KEY = Object.freeze('+JSON.stringify(pinnedPublicKey,null,2)+');');
await writeFile(frontendCrypto,updated,'utf8');
await writeFile(privateKeyFile,privateDer.toString('base64')+'\n',{encoding:'utf8',mode:0o600});
console.log('已生成新的 P-256 服务端密钥对。');
console.log('前端公钥已更新：'+frontendCrypto);
console.log('私钥已写入（已加入 .gitignore）：'+privateKeyFile);
console.log('');
console.log('请先提交前端公钥变更，然后在 hfut-backend 目录执行：');
console.log('  cat private-bank-ecdh-private-key.txt | npx wrangler secret put QBANK_PRIVATE_BANK_ECDH_PRIVATE_KEY');
console.log('密钥配置成功并完成部署后，立即删除私钥文件：');
console.log('  rm -f private-bank-ecdh-private-key.txt');
console.log('不要把私钥文件、终端输出或任何私钥内容提交到 Git。');
