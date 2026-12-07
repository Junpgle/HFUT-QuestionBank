import test from 'node:test';
import assert from 'node:assert/strict';
import { legacySquareDestination, startupIntroductionDestination } from './studyNavigation.js';
test('old bank-square URL preserves contribution and unrelated parameters', () => {
  assert.equal(legacySquareDestination('?view=bank-square'), '/square');
  assert.equal(legacySquareDestination('?view=bank-square&contribute=extension'), '/square?contribute=extension');
  assert.equal(legacySquareDestination('?view=bank-square&subject=custom-one&source=share'), '/square?subject=custom-one&source=share');
});
test('normal homepage and extension custom import are not redirected', () => {
  assert.equal(legacySquareDestination(''), null);
  assert.equal(legacySquareDestination('?login=1'), null);
  assert.equal(legacySquareDestination('?view=bank-square&import=extension'), null);
});

function mockStorage(values = {}) {
  return { length: Object.keys(values).length, key: index => Object.keys(values)[index], getItem: key => Object.hasOwn(values, key) ? values[key] : null };
}
function mockStore(values = {}) {
  return { keys: async () => Object.keys(values), getItem: async key => values[key] };
}
function startup(overrides = {}) {
  return startupIntroductionDestination({
    hash: '#/', storage: mockStorage(), progressStore: mockStore(), smartStore: mockStore(), ...overrides,
  });
}
test('cold startup sends empty guests to product introduction, even with empty progress containers', async () => {
  assert.equal(await startup({hash: ''}), '/introduce');
  assert.equal(await startup({hash: '#'}), '/introduce');
  assert.equal(await startup({storage: mockStorage({theme:'dark',app_history:'[]'}),progressStore:mockStore({app_brushedIds:[],app_custom_notes:{},custom_subjects_list:[]}),smartStore:mockStore({'guest:course':{events:[]}})}), '/introduce');
});
test('logged-in users and guests with real local study records remain on homepage', async () => {
  assert.equal(await startup({storage: mockStorage({auth_token:'token'})}), null);
  assert.equal(await startup({storage: mockStorage({app_history:'[{"questionId":"one"}]'})}), null);
  assert.equal(await startup({progressStore: mockStore({app_favoriteIds:['one']})}), null);
  assert.equal(await startup({progressStore: mockStore({custom_subjects_list:[{id:'custom_one'}]})}), null);
  assert.equal(await startup({progressStore: mockStore({app_lastSession_course:{mode:'quiz',questions:[{id:'one'}]}})}), null);
  assert.equal(await startup({smartStore:mockStore({'guest:course':{events:[{kind:'plan'}]}})}), null);
  assert.equal(await startup({storage:mockStorage({'hf_study_time_v1:guest:local:123:tab':'[{"start":1}]'})}), null);
});
test('startup never redirects deep links, safe mode, or uncertain storage', async () => {
  for (const hash of ['#/square','#/introduce','#/account','#/?import=extension','#/?view=bank-square','#/?login=1']) assert.equal(await startup({hash}), null);
  assert.equal(await startup({search:'?source=share'}), null);
  assert.equal(await startup({safeMode:true}), null);
  assert.equal(await startup({progressStore:{keys:async()=>{throw Error('unavailable');}}}), null);
  assert.equal(await startup({storage:mockStorage({app_history:'invalid json'})}), null);
});
