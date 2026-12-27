import type { SelfTest } from './types';
import { TESTS as fd } from './fd';
import { TESTS as tx } from './tx';
import { TESTS as ec } from './ec';
import { TESTS as ps } from './ps';
import { TESTS as nb } from './nb';
import { TESTS as vb } from './vb';
import { TESTS as gn } from './gn';
import { TESTS as xn } from './xn';
import { TESTS as bi } from './bi';
import { TESTS as vf } from './vf';
import { TESTS as dr } from './dr';
import { TESTS as ub } from './ub';
import { TESTS as ac } from './ac';
import { TESTS as hn } from './hn';
import { TESTS as pg } from './pg';
import { TESTS as ct } from './ct';
import { TESTS as sy } from './sy';
import { TESTS as mm } from './mm';
import { TESTS as kc } from './kc';
import { TESTS as em } from './em';

export type { SelfTest };
/** Hand-worked numbers every formula must reproduce; run by scripts/check-content.ts before each build. */
export const SELF_TESTS: SelfTest[] = [...fd, ...tx, ...ec, ...ps, ...nb, ...vb, ...gn, ...xn, ...bi, ...vf, ...dr, ...ub, ...ac, ...hn, ...pg, ...ct, ...sy, ...mm, ...kc, ...em];
