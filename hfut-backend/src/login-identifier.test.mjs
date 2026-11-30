import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {authenticateLoginIdentifier} from './login-identifier.js';

function fixture(){
  const sql=new DatabaseSync(':memory:');
  sql.exec(`CREATE TABLE Users(id INTEGER PRIMARY KEY,username TEXT UNIQUE,email TEXT,email_verified INTEGER,password_hash TEXT);
    INSERT INTO Users VALUES
    (1,'Alice','Alice@example.test',1,'secret-one'),
    (2,'Bob','bob@example.test',0,'secret-two'),
    (3,'legacy',NULL,1,'secret-three'),
    (4,'duplicate1','duplicate@example.test',1,'secret-four'),
    (5,'duplicate2','DUPLICATE@example.test',1,'secret-five'),
    (6,'Alice@example.test','other@example.test',1,'secret-six'),
    (7,'same@example.test','another@example.test',1,'same-secret'),
    (8,'same-owner','same@example.test',1,'same-secret'),
    (9,'self@example.test','self@example.test',1,'self-secret');`);
  const db={prepare(query){return {bind(...args){return {
    first:async()=>sql.prepare(query).get(...args),
    all:async()=>({results:sql.prepare(query).all(...args)})
  };}};}};
  return {sql,login:(identifier,password)=>authenticateLoginIdentifier(db,identifier,password,async(user,secret)=>user.password_hash===secret)};
}

test('支持原用户名、忽略邮箱大小写以及重置后的密码',async()=>{
  const {sql,login}=fixture();
  try{
    assert.equal((await login('Alice','secret-one')).id,1);
    assert.equal((await login('  ALICE@EXAMPLE.TEST  ','secret-one')).id,1);
    assert.equal(await login('alice','secret-one'),null);
    assert.equal((await login('legacy','secret-three')).id,3);
    sql.prepare('UPDATE Users SET password_hash=?,email_verified=1 WHERE id=2').run('new-secret');
    assert.equal((await login('bob@example.test','new-secret')).id,2);
    assert.equal(await login('bob@example.test','secret-two'),null);
  }finally{sql.close();}
});

test('拒绝错误密码、未知账号、未验证邮箱与重复邮箱',async()=>{
  const {sql,login}=fixture();
  try{
    assert.equal(await login('Alice','wrong'),null);
    assert.equal(await login('unknown','secret-one'),null);
    assert.equal(await login('bob@example.test','secret-two'),null);
    assert.equal((await login('Bob','secret-two')).id,2); // 原路由仍返回邮箱验证提示
    assert.equal(await login('duplicate@example.test','secret-four'),null);
    assert.equal((await login('duplicate1','secret-four')).id,4);
    assert.equal(await login(null,'secret-one'),null);
    assert.equal(await login('Alice',null),null);
  }finally{sql.close();}
});

test('用户名与其他邮箱重合时只接受唯一密码匹配，同一账号不重复验证',async()=>{
  const {sql,login}=fixture();
  try{
    assert.equal((await login('Alice@example.test','secret-one')).id,1);
    assert.equal((await login('Alice@example.test','secret-six')).id,6);
    assert.equal(await login('same@example.test','same-secret'),null);
    assert.equal((await login('self@example.test','self-secret')).id,9);
  }finally{sql.close();}
});
