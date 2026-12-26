import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS, findProducts, fromListing, lookUp, parseQuantity, sureWords } from '../src/products.js';
import { capacity, cleanPresets, volume } from '../src/size.js';

const close = (a, b, by) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);

test('typing a product finds it in the list, whatever the order of the words', () => {
  assert.equal(findProducts('owala')[0].name, 'Owala FreeSip 19 oz');
  assert.equal(findProducts('owala 24')[0].name, 'Owala FreeSip 24 oz');
  assert.equal(findProducts('yogurt fage').length, 3);
  assert.equal(findProducts('Fage Yoghurt').length, 3);
  assert.deepEqual(findProducts(''), []);
  assert.deepEqual(findProducts('zzz'), []);
  assert.equal(findProducts('owala')[0].sure, 'about');
  // An insulated bottle is a tumbler, never a soda bottle.
  for (const word of ['owala', 'hydro flask', 'yeti', 'stanley']) assert.ok(findProducts(word).every((one) => ['flask', 'tumbler'].includes(one.item.look)), word);
  assert.equal(findProducts('owala').length, 5);
  assert.equal(findProducts('owala sway')[0].item.look, 'tumbler');
  assert.equal(findProducts('owala swing')[0].name, 'Owala FreeSip Sway 30 oz');
  assert.equal(findProducts('owala 24')[0].item.look, 'flask');
});

test('every product in the list is a sound size that holds about what it says', () => {
  assert.equal(cleanPresets(PRODUCTS.map((product) => ({ ...product, id: 'found' }))).length, PRODUCTS.length);
  for (const product of PRODUCTS) {
    assert.ok(product.name.length <= 40, product.name);
    if (!product.holds) continue;
    const [found] = findProducts(product.name);
    assert.ok(volume(found.item) > capacity(found.item) * 0.6, `${product.name} is smaller than what it holds`);
  }
});

test('an amount on a pack is read as what one pack holds', () => {
  close(parseQuantity('500 ml'), 5e-4, 1e-9);
  close(parseQuantity('5.3oz'), 5.3 * 29.5735e-6, 1e-8);
  close(parseQuantity('6 x 125 g'), 1.25e-4, 1e-9);
  close(parseQuantity('1,5 L'), 1.5e-3, 1e-9);
  close(parseQuantity('170'), 1.7e-4, 1e-9);
  close(parseQuantity('32 fl oz'), 32 * 29.5735e-6, 1e-8);
  assert.equal(parseQuantity(''), null);
  assert.equal(parseQuantity('family pack'), null);
});

test('a grocery listing becomes an estimated size of a fitting shape', () => {
  const cup = fromListing({ product_name: 'Total 0% Milkfat', brands: ['xx:fage'], quantity: '5.3oz', categories_tags: ['en:yogurts'] });
  assert.equal(cup.name, 'Fage Total 0% Milkfat 5.3oz');
  assert.equal(cup.item.look, 'cup');
  assert.equal(cup.sure, 'estimated');
  assert.match(sureWords(cup), /Estimated from the amount \(5\.3oz\)/);
  close(capacity(cup.item), 5.3 * 29.5735e-6, 1e-7);
  assert.equal(fromListing({ product_name: 'Greek yogurt', quantity: '32oz' }).item.look, 'deli');
  assert.equal(fromListing({ product_name: 'Orange juice', quantity: '1 l' }).item.look, 'bottle');
  assert.equal(fromListing({ product_name: 'Corn flakes', quantity: '500 g' }).item.shape, 'box');
  assert.equal(fromListing({ product_name: 'Corn flakes' }), null);
  assert.equal(fromListing({ quantity: '500 g' }), null);
  assert.ok(fromListing({ product_name: 'A very long product name that goes on and on and on', quantity: '500 g' }).name.length <= 40);
});

test('looking online sends only the words and keeps what can be sized', async () => {
  let asked;
  const fetcher = async (url, options) => {
    asked = { url, options };
    return { ok: true, json: async () => ({ hits: [{ product_name: 'Fage 2%' }, { product_name: 'Fage 2%', brands: ['xx:fage'], quantity: '500 g' }, { product_name: 'Fage 2%', brands: ['xx:fage'], quantity: '500 g' }] }) };
  };
  const found = await lookUp('fage yogurt', fetcher);
  assert.equal(found.length, 1);
  assert.match(asked.url, /^https:\/\/search\.openfoodfacts\.org\/search\?q=fage\+yogurt&/);
  assert.equal(asked.options.credentials, 'omit');
  await assert.rejects(lookUp('x', async () => ({ ok: false, status: 503 })));
});
