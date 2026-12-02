import test from 'node:test';
import assert from 'node:assert/strict';
import { detectLanguage } from './languages.js';

test('detects TypeScript by extension',()=>assert.equal(detectLanguage('src/app.ts').language?.id,'typescript'));
test('detects shell from shebang',()=>assert.equal(detectLanguage('script','#!/usr/bin/env bash\necho ok').language?.id,'shell'));
test('flags ambiguous C header',()=>assert.equal(detectLanguage('header.h').ambiguous,true));
test('identifies C++ header content',()=>assert.equal(detectLanguage('header.h','namespace sample {}').language?.id,'cpp'));
test('refuses unknown file types',()=>assert.equal(detectLanguage('blob.unknown').confidence,0));
