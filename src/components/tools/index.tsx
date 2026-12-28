import type { ReactElement } from 'react';
import { TOOLS_FD } from './Fd';
import { TOOLS_TX } from './Tx';
import { TOOLS_EC } from './Ec';
import { TOOLS_PS } from './Ps';
import { TOOLS_NB } from './Nb';
import { TOOLS_VB } from './Vb';
import { TOOLS_GN } from './Gn';
import { TOOLS_XN } from './Xn';
import { TOOLS_BI } from './Bi';
import { TOOLS_VF } from './Vf';
import { TOOLS_DR } from './Dr';
import { TOOLS_UB } from './Ub';
import { TOOLS_AC } from './Ac';
import { TOOLS_HN } from './Hn';
import { TOOLS_PG } from './Pg';
import { TOOLS_CT } from './Ct';
import { TOOLS_SY } from './Sy';
import { TOOLS_MM } from './Mm';
import { TOOLS_KC } from './Kc';
import { TOOLS_EM } from './Em';

/** Every interactive tool, by the key topics use. */
export const TOOLS: Record<string, () => ReactElement> = {
  ...TOOLS_FD, ...TOOLS_TX, ...TOOLS_EC, ...TOOLS_PS, ...TOOLS_NB, ...TOOLS_VB, ...TOOLS_GN, ...TOOLS_XN, ...TOOLS_BI, ...TOOLS_VF, ...TOOLS_DR, ...TOOLS_UB, ...TOOLS_AC, ...TOOLS_HN, ...TOOLS_PG, ...TOOLS_CT, ...TOOLS_SY, ...TOOLS_MM, ...TOOLS_KC, ...TOOLS_EM,
};
