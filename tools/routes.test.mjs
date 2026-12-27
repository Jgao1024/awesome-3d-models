import test from 'node:test';
import assert from 'node:assert/strict';
import { home, parseRoute, routeHash, categoryNames } from '../gallery/routes.js';
import { albums } from '../gallery/albums.js';

test('home and stable model, category, album routes',()=>{
  for(const hash of ['', '#', '#/']) assert.deepEqual(parseRoute(hash),home());
  for(const [type,id] of [['model','canton-tower'],['category','static'],['album','architecture']]) {
    const route={type,id,q:''};
    assert.equal(routeHash(route),'#/'+type+'/'+id);
    assert.deepEqual(parseRoute(routeHash(route)),route);
  }
});
test('Chinese category names, reserved URI characters and search round-trip',()=>{
  const route={type:'classification',id:'建筑 / 中国地标 + #? 100% 🏙️',q:'广州 缩放 + / # ? & = % 🏙️'};
  assert.deepEqual(parseRoute(routeHash(route)),route);
  assert.deepEqual(categoryNames({category:'建筑 / 中国地标'}),['建筑','中国地标']);
  assert.equal(new URL(routeHash(route),'https://example.org/awesome-3d-models/?host=pages').pathname,'/awesome-3d-models/');
  assert.equal(routeHash({type:'model',id:'canton-tower',q:'private context'}),'#/model/canton-tower');
});
test('malformed routes do not throw or accidentally match',()=>{
  for(const hash of ['#old','#/model/','#/model/a/b','#/model/%FF','#/category/name/%','#/album/arch/', '#/unknown/anything', '#/category/name/'])
    assert.equal(parseRoute(hash),null,hash);
});
test('album identifiers are stable, valid and distinguishable',()=>{
  assert.equal(new Set(albums.map(a=>a.id)).size,albums.length);
  for(const a of albums) {
    assert.match(a.id,/^[a-z0-9][a-z0-9-]*$/);
    assert.equal(parseRoute(routeHash({type:'album',id:a.id})).id,a.id);
  }
  assert.equal(albums.find(a=>a.name==='建筑城市').id,'architecture');
});
