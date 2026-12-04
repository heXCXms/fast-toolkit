import * as array from './array.ts';
import * as collection from './collection.ts';
import * as object from './object.ts';
import * as string from './string.ts';
import * as lang from './lang.ts';
import * as fn from './function.ts';
import * as asyncUtils from './async.ts';
import * as math from './math.ts';
import * as number from './number.ts';
import * as date from './date.ts';
import * as util from './util.ts';
import * as seq from './seq.ts';
import * as media from './media.ts';
import * as cryptoUtils from './crypto.ts';
import * as streamUtils from './stream.ts';
import * as webUtils from './web.ts';

export * from './array.ts';
export * from './collection.ts';
export * from './object.ts';
export * from './string.ts';
export * from './lang.ts';
export * from './function.ts';
export * from './async.ts';
export * from './math.ts';
export * from './number.ts';
export * from './date.ts';
export * from './util.ts';
export * from './seq.ts';
export * from './media.ts';
export * from './crypto.ts';
export * from './stream.ts';
export * from './web.ts';

export const VERSION = '1.2.0';

const ft = {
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
  ...media,
  ...cryptoUtils,
  ...streamUtils,
  ...webUtils,
};

export default ft;
