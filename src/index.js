import * as array from './array.js';
import * as collection from './collection.js';
import * as object from './object.js';
import * as string from './string.js';
import * as lang from './lang.js';
import * as fn from './function.js';
import * as asyncUtils from './async.js';
import * as math from './math.js';
import * as number from './number.js';
import * as date from './date.js';
import * as util from './util.js';
import * as seq from './seq.js';

export * from './array.js';
export * from './collection.js';
export * from './object.js';
export * from './string.js';
export * from './lang.js';
export * from './function.js';
export * from './async.js';
export * from './math.js';
export * from './number.js';
export * from './date.js';
export * from './util.js';
export * from './seq.js';

export const VERSION = '1.0.0';

const sd = {
  VERSION,
  ...array,
  ...collection,
  ...object,
  ...string,
  ...lang,
  ...fn,
  ...asyncUtils,
  ...math,
  ...number,
  ...date,
  ...util,
  ...seq,
};

export default sd;
