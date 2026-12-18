import {matchPrivateBankQuestions,privateBankQuestionIdentity,privateBankAnswerIdentity} from './privateBankQuestionIdentity.js';

const bank='dafd949c69664a0dbeb4ef50f6413f0b';
// 仅用于从第 5 版更新。索引为逐题复核过的「新内容摘要 → 旧内容摘要」。
// 摘要包含题型、题干、完整选项和答案，不依赖导入顺序或线上随机 ID。
// Q573 的正误发生反转，必须走普通答案修订流程，不能加入此表。
const revisionsV5=new Map([
  ['818a29cf2c25260fc9b6ffe1368101e5cb203cf405fb1dd917022ceb6d5b4d8a','49777b7780407f9fc66b7304e1273a9f6f3c1d55e64e36c66834921236e2e258'], // Q15
  ['ddd151d541e66459922d4aa43b023cb1946a00cc1f1b2ab6799646119432b897','0d4a2ab815433f436d6b3b93dd2996d9d24a0c9496294f2132e3033e10d28fa8'], // Q18
  ['6524147298df541e875d1f1d5d031d69491548e323d4cd020ff2aefbbca8b575','9f556a76fca21db2ab70fbd7f0bc47072bc7e9f6ef45d2bae2c9d59829442d57'], // Q43
  ['05406e9c4396cbe1ef6adf55be3702f968827994235c1c64c3c6c905e2904c48','78c773f5bd12c9aceb2b902c4b4a2febd04f54970448888d135d2fcdd51ec19c'], // Q65
  ['e04c94b997ab5e8469fbd05b0bb875a4c943a196d2a173072907dec58439877b','a505f6511ea05e1f2570be41568384efe9ace3723b0feacaadb80bac6f40583b'], // Q130
  ['40a32bf93a96fd21798d46b1c425d9ea293a51f045c73068833d6ea0c2d6461c','6ef9a594ff0e4ef1ddd87b1909d1acd2ede129f75879f2d0b27eefd810c364e9'], // Q184
  ['ccf7574e6d5aa7fbe71127844d5fc9e731ac9b9597ef0c1f818b2ec9695a1a36','c6cc69d4d1e9e19fb635b4f48dea0c9df43c6271ca4f4767807704a4f4f1f4e8'], // Q288
  ['1b6a1040d2297b1fb3972270dbb64ded435c6bd936ed3376485727ddf3702885','534c059d0b45d7d4e1ef0a03a93264bcd8910280163443291909fef66cd0e243'], // Q366
  ['a1eda6c60e7e9d16ef3195d4a377fd77cacc6c6f03e4035e7808062ae86006a4','e3b76bbde2ad22e8b35887fadd52e846c3a8d66e6b42d6c36ddedd46ddd62be4'], // Q371
  ['32d93aa61d31cc9afbcf153071b667cc4699ab4044198ecca87bb801e221fa3f','05940fce89009b2ac0bbf54e4789048f6adf7a95125b34abe7fb5e39b604f174'], // Q373
  ['f3c71b8035a225ce1b838b6ae968a1ae0dff31be8ebbde34e650d1171d88e2e4','f2a88fa36dd9eea960855ae65962eae9656b92ac35e08b63a1ba080baefd643c'], // Q386
  ['cab22d56f61689a6b8cdb3614f06c3d4a7df75a1533c420b1055c32085ce4422','8094a0f91b87557b3e68684dc82ed509ff2feeea6d676a31236f240b68b4fd97'], // Q451
  ['a6403f5c0448a65f6a3279966bb8d7f92dd1d0d05ec321cbf28cae737aaead24','c6ad1e53602a519d68eea0836c032bfa32df528e2b8b5ecf36ba0acd8502e78d'], // Q466
  ['264f5804b131231c9fda26983511e61a61fdd0c46e5fb6adb4237e45ab32bbc5','8449edfcc6fb86b4d3b24ec2ff91f97476444d8a5fe13d6017390dd9e32eb394'], // Q473
  ['9fb5f5de385cce2312b6d02d874d1f3170f3a4997895df5d5986da5c2b1c3676','ddd6a86f87102896bf44cf888b1ee295f58e1e62f641b978b3755fca18da2891'], // Q481
  ['58fe38c9546eadb7995557f13d7ceeeaaabc36b9b083fa1ea4d745f62043786a','e4b042fd1c496b98acd191c70ddefe420e85dc0da775da8fd2d5fea814cf49f5'], // Q484
  ['6aa42dad4b5caeaf6a3a673bbc2d04b81bed74a7272e24101deb100fe8bea508','6693bcdca919e40108e2dc37884c6392ad512b7fac7d10d983724d0b27a5bf07'], // Q485
  ['507d8a5838b7bd490e15852e6fccab08d27339ebbed7221e0480464c25cd5717','06bb1071038efe5aea2f166b8fe18ff36540d9de259e1936b71b7d15463ea72c'], // Q486
  ['e009779ac3db67045ae9731f5b44f913afdc92ca41494df33520c58310f722e7','c8b7a11c900cfbf9c5dc29587baccae2aebc5b0c83f8ea6c40fa8a06e7948b88'], // Q493
  ['c42d13385e9a37122f3b21ea259a6495dbadc628c271a2339699f86088c11f8b','5c70498c2f36a0edbd34f64a3fb6ef5e1a7e31e48c808eb89ca64e52093bda69'], // Q500
  ['7385a1df0532f82414dfc379abcce7a1063c3954292e48243bf257e1ca39fabe','e73c5a505c0632afed81f0de5d85b433e6e6d13d937a4de52fd574a4546c5d64'], // Q508
  ['a1bb88c383b95adc30ae82896ef1182cf0cbfdc8c43f89d5ce52085c40e77b8c','c925ddc6a8ac42dcfe5e1815311fdc7011570934b1600f073f945688b7869a08'], // Q509
  ['edbecf1fd4563089134d3ff2340fed8488e3020da50eb2b92ddfed4cbc864192','7af0fe21470656d2b49a8f118e204649a812fa6342679d693027fc0e8a6cc12c'], // Q534
  ['7954a38385389ee69dbf512181cdae63c8012aae063103950416874706e70fbc','1a6e1c3910aac3f4d889e8eba493daef398eb7dfa54d1a8f162c2daadd31b7b3'], // Q539
  ['a16aff91b55fe54fa3ae8fc5b67ee45f14b7825de20c91369d565d3be2096578','7d078775deb3d07c83ce20f072a1f4fda642726b24dcffb16dc3cbb68f14f67d'], // Q552
  ['05c5f7b66a7c42faa7b309f86bb22dfa953b72b6f49676d8736b4d6c10c3d312','2148a4f76df86a43ef4717d7ff75635f1c6f6e64bacce9225e90c7df4c4e98ad'], // Q553
  ['73dc75668f81f42b3f633c7d81128cff83e5f88b823b32eccdc60c4b4215d2e5','5954767e66ec1e26fc49a9eb99500f044c1cffe5f0949dd2474f80a34f81b91e'], // Q567
]);


// v6 -> v7: 20 audited wording/option-normalization changes.
// Each key is the incoming v7 fingerprint; each value is the exact v6 private
// question fingerprint. This restores the known historical IDs without relying
// on question order. These pairs were checked to preserve the selected answer.
const revisionsV6=new Map([
  ['4a70c31780714579007bc8a3883588cd80c944e516b8de8985bd2aed6edd86e8','cab22d56f61689a6b8cdb3614f06c3d4a7df75a1533c420b1055c32085ce4422'], // Q451 -> private Q133
  ['1c72e787b8f6062fbfaef20689acf69be749ed1750a73905c018926e8558cae5','ad986a3fd8f8d39bfc1dab10238331475e6be3760e879933a71424f24ec204a2'], // Q457 -> private Q1506
  ['de1f8e49f79f68ad4449a1f53d62ff4608670b7668b5158029dfe1c50971b846','e8787df22dacdbde78e7baff95f90ff16b0de93bda673f448307fe61c9b609e7'], // Q465 -> private Q1512
  ['2b4fd8dc384cd851dda16aac1f3df63bafdf4736ca8c900dc47ebbc598d5180d','a6403f5c0448a65f6a3279966bb8d7f92dd1d0d05ec321cbf28cae737aaead24'], // Q466 -> private Q1513
  ['8449edfcc6fb86b4d3b24ec2ff91f97476444d8a5fe13d6017390dd9e32eb394','264f5804b131231c9fda26983511e61a61fdd0c46e5fb6adb4237e45ab32bbc5'], // Q473 -> private Q168
  ['ddd6a86f87102896bf44cf888b1ee295f58e1e62f641b978b3755fca18da2891','9fb5f5de385cce2312b6d02d874d1f3170f3a4997895df5d5986da5c2b1c3676'], // Q481 -> private Q184
  ['6f6782fb9adaacdd30146ca14db0e6cff090ae9fa1f22659500536d77ec2d29a','16e6fcc065edb0f99ae96c915fb847fc1217c3088942dfe91a4fbba7656a8b84'], // Q482 -> private Q1522
  ['1f478595c368a709033ea28b77a0bfda026df269082e00ec413c1709a16ff2cc','6aa42dad4b5caeaf6a3a673bbc2d04b81bed74a7272e24101deb100fe8bea508'], // Q485 -> private Q178
  ['275a7a4c6225bd2bca0b4bcfb7f6e530ab463bfc49b71fb26e72bf65d37e8824','74d5bf8efaa0dcdc91eaaebea5c8b05c5abb85eb71b1c0ae9a59a3517734c9b7'], // Q492 -> private Q200
  ['c8b7a11c900cfbf9c5dc29587baccae2aebc5b0c83f8ea6c40fa8a06e7948b88','e009779ac3db67045ae9731f5b44f913afdc92ca41494df33520c58310f722e7'], // Q493 -> private Q203
  ['d5059415d267edd235888e9db5a4ffc6c836b5a61336c73703838cd7b308a950','d60ec952e6c75b6c91d5ea1588198fa00449edbb010dcfdcfa60a192c4441c7e'], // Q497 -> private Q1526
  ['9b74b5b7c08a39a730f7980322f281ba6501dbfee92a07724a49f786bffbc3aa','95175b1b8c33b7ee902a621d8fdb6f1d2d762fcd754b0f2e2eb1c84acc436d6a'], // Q498 -> private Q1527
  ['4d9dd4bec74cfcc30b5deace3b15b3eff2614916a004dc6e70a0c1eb342ef3f3','8f31676d0ceb5f562085c049f55534750683471c5d01401557668e23a10973f0'], // Q501 -> private Q1530
  ['5d5f145b5224a65111f763f077188e08b1d6eb87c4049cf48e6f9cc487cea6c1','8ae13e584bf3674151c81028a6e55b1ce096e6a8fe40108e10dd6a34445b6657'], // Q508 -> private Q220
  ['6307ce4cac8ac87941b5c8114425fabec8640d01b0ee0851f94aec1763737160','d7b7785ecf0dd1e3a747abe71ea180429a7ec0a1c96d4a6b7639098a962753ca'], // Q527 -> private Q1599
  ['3c366f92522492074f542a0267b35bcaa69b0de9fc9110ef33eb1927ae267aa6','52e800dbab7f79fca0e9b996194afdb4ae79b164aa7eb8b6621d853ad932e18b'], // Q528 -> private Q1545
  ['0c4597dfca614cadbb621ebe02dc1a366689ced75575ed048136ca0aa371a4aa','11ba669bfb80f9eebe5a63558c049143cee712a43c0c9751b473330ecb9e14d4'], // Q532 -> private Q1600
  ['21d3cc0a96ac20dee4b42617c21abcc1315c5ee41010da88f1c132ecad3be58d','61a75d5aac69f067443641c02190c314471652f0fb887fa07ac97e1241b930ac'], // Q537 -> private Q1553
  ['49b709e4a0a8610658f56448b44cdfe5b9b9d9d505ee1c39067cfcea052af3a7','73dc75668f81f42b3f633c7d81128cff83e5f88b823b32eccdc60c4b4215d2e5'], // Q567 -> private Q1567
  ['645589586857837d52ef1e7c55bf711e7a5a5aadb47a66bfdae8dab00263bac9','30ddf9bb404fe1ffa4006ced1d84fe105b0ff2baa3e836cef9dc24c4c659a87d'], // Q575 -> private Q1571
]);

async function fingerprint(q){
  const value=JSON.stringify([privateBankQuestionIdentity(q),privateBankAnswerIdentity(q)]);
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}

export async function matchBankImport(existing,incoming,bankId,version){
  if(bankId!==bank||![5,6].includes(version))return matchPrivateBankQuestions(existing,incoming);
  const [previous,current]=await Promise.all([existing,incoming].map(list=>Promise.all(list.map(fingerprint))));
  const unique=new Map();
  previous.forEach((key,index)=>unique.set(key,unique.has(key)?null:existing[index]));
  const duplicate=new Set();
  const seen=new Set();
  for(const key of current){
    if(seen.has(key))duplicate.add(key);
    seen.add(key);
  }
  // 只在匹配阶段还原旧文案。上传仍使用用户提交的新题，常规重复检查保持生效。
  const comparable=incoming.map((q,i)=>{
    const key=current[i],oldKey=(version===5?revisionsV5:revisionsV6).get(key);
    if(!oldKey||duplicate.has(key)||seen.has(oldKey)||unique.has(key))return q;
    return unique.get(oldKey)||q;
  });
  return matchPrivateBankQuestions(existing,comparable);
}
