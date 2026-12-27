// কাজের সীমা: admin যে ইউজারকে কাজ বণ্টন করেছেন, তিনি শুধু সেই কাজ (আর নিজের আগে করা রেকর্ড) দেখেন।
// users/{uid}.works না থাকলে (এখনো বণ্টন করা হয়নি) আগের মতোই চলে। এই তালিকা Firestore rules-এর সাথে মিলতে হবে।
import {S} from './state.js';

export const WORK_ITEMS = {
  ac: ['AC'], cctv: ['CCTV'], copier: ['PHC', 'COPIER'], pabx: ['PABX', 'TEL'], works: ['WORKS', 'REN'], decor: ['DECOR', 'REN'],
  car: ['VEH', 'CAR'], generator: ['GEN'], furniture: ['FUR'], sign: ['SGN'], other: ['OTH', 'UPS', 'IT', 'STN', 'PRN'],
};
export const limited = () => !!(S.profile && S.profile.role !== 'admin' && Array.isArray(S.profile.works));
export const myWorks = () => (limited() ? S.profile.works.filter(k => WORK_ITEMS[k]) : []);
export const canWork = k => !limited() || S.profile.works.includes(k);
export const myItems = () => [...new Set(myWorks().flatMap(k => WORK_ITEMS[k]))];
export const canItem = c => !limited() || myItems().includes(c);
export const myCats = cats => cats.filter(c => canWork(c[0]));
