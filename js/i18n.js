// বাংলা ও English লেখা। দুই তালিকার চাবি (key) সমান থাকতে হবে: npm run test:i18n
export const BN = {
  'app.name': 'ক্রয় ট্র্যাকার', loading: 'লোড হচ্ছে…', empty: 'কিছু পাওয়া যায়নি।', saved: 'সংরক্ষিত হয়েছে',
  'u.lakh': 'লক্ষ', 'u.crore': 'কোটি',
  'btn.cancel': 'বাদ দিন', 'btn.save': 'সংরক্ষণ', 'btn.close': 'বন্ধ', 'btn.ok': 'ঠিক আছে', 'btn.delete': 'মুছুন', 'btn.edit': 'সম্পাদনা',
  'btn.create': 'তৈরি করুন', 'btn.reset': 'আগের অবস্থায় ফিরুন', 'btn.password': 'পাসওয়ার্ড', 'btn.logout': 'লগআউট', 'btn.theme': 'গাঢ়/হালকা',
  'confirm.title': 'নিশ্চিত করুন',
  'err.fatal': 'সফটওয়্যার চালু করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।', 'err.load': 'এই পাতা লোড করা যায়নি।', 'err.act': 'কাজটি হয়নি।',
  'setup.msg': 'Firebase-এর সেটিং এখনও বসানো হয়নি। js/config.js ফাইলে firebaseConfig-এর মান বসান।',

  'login.sub': 'ক্রয়, দরপত্র ও বিলের হিসাব। চালাতে লগইন করুন।', 'login.email': 'ইমেইল', 'login.password': 'পাসওয়ার্ড', 'login.go': 'লগইন', 'login.forgot': 'পাসওয়ার্ড ভুলে গেছেন?',
  'login.bad': 'ইমেইল বা পাসওয়ার্ড ঠিক নয়।', 'login.many': 'অনেকবার ভুল হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।', 'login.net': 'ইন্টারনেট সংযোগ পাওয়া যায়নি।',
  'login.disabled': 'এই অ্যাকাউন্ট বন্ধ আছে।', 'login.fail': 'লগইন করা যায়নি।', 'login.needEmail': 'আগে উপরের ঘরে আপনার ইমেইল লিখুন।',
  'login.resetSent': 'ইমেইলটি নিবন্ধিত থাকলে পাসওয়ার্ড বদলের লিংক পাঠানো হয়েছে।', 'login.noAccess': 'এই অ্যাকাউন্টের এই সফটওয়্যারে প্রবেশের অনুমতি নেই। admin-এর সাথে যোগাযোগ করুন।',
  'login.inactive': 'আপনার অ্যাকাউন্ট বন্ধ করা হয়েছে।', 'login.idle': 'অনেকক্ষণ কিছু না করায় নিরাপত্তার জন্য লগআউট করা হয়েছে।',

  'nav.dash': 'ড্যাশবোর্ড', 'nav.purchases': 'ক্রয় ইতিহাস', 'nav.vendors': 'vendor', 'nav.audit': 'অডিট লগ', 'nav.users': 'ইউজার', 'nav.settings': 'সেটিংস',
  'nav.about': 'সম্পর্কে', 'nav.soon': 'শীঘ্রই', 'nav.g1': 'ক্রয় ও সেবা', 'nav.g2': 'তালিকা', 'nav.g3': 'রিপোর্ট ও হিসাব', 'nav.admin': 'ব্যবস্থাপনা', 'nav.more': 'আরও',
  'role.admin': 'Master admin', 'role.user': 'এন্ট্রি ইউজার',
  'type.works': 'কাজ', 'type.goods': 'পণ্য', 'type.physical': 'ভৌতসেবা',
  'st.active': 'সক্রিয়', 'st.inactive': 'নিষ্ক্রিয়', 'st.pending': 'অপেক্ষমাণ', 'st.approved': 'অনুমোদিত',
  'f.name': 'নাম', 'f.nameBn': 'বাংলা নাম', 'f.nameEn': 'ইংরেজি নাম', 'f.email': 'ইমেইল', 'f.role': 'ভূমিকা', 'f.status': 'অবস্থা', 'f.updated': 'সর্বশেষ বদল', 'f.password': 'পাসওয়ার্ড', 'f.phone': 'ফোন',

  'pw.title': 'পাসওয়ার্ড বদলান', 'pw.cur': 'বর্তমান পাসওয়ার্ড', 'pw.new': 'নতুন পাসওয়ার্ড', 'pw.new2': 'নতুন পাসওয়ার্ড আবার',
  'pw.rule': 'পাসওয়ার্ড কমপক্ষে {n} অক্ষরের, অক্ষর ও সংখ্যা দুটোই থাকতে হবে।', 'pw.mismatch': 'দুই জায়গায় নতুন পাসওয়ার্ড মেলেনি।', 'pw.done': 'পাসওয়ার্ড বদলানো হয়েছে।', 'pw.wrong': 'বর্তমান পাসওয়ার্ড ঠিক নয়।',

  'dash.hello': 'স্বাগতম, {name}', 'dash.todo': 'শুরুর কাজ (শুধু admin দেখছেন):', 'dash.phase2': 'পর্ব ২-এ চালু হবে',
  'dash.w.defaults': 'সেটিংস এখনও সংরক্ষণ করা হয়নি, প্রাথমিক মান দেখাচ্ছে। সেটিংসে গিয়ে আইটেম কোড ও সীমা ঠিক করে সংরক্ষণ করুন।',
  'dash.w.blank': '{n}টি টাকার সীমা বসানো হয়নি (সেটিংস → টাকার সীমা)।', 'dash.w.unver': '{n}টি সীমা "যাচাই করা হয়নি" অবস্থায় আছে। PPR 2025 বা ব্যাংকের নীতি দেখে নিশ্চিত করুন।',
  'dash.w.pending': '{n}টি নতুন vendor অনুমোদনের অপেক্ষায়।', 'dash.vendors': 'অনুমোদিত vendor', 'dash.pending': '{n}টি অপেক্ষমাণ', 'dash.itemcodes': 'আইটেম কোড',
  'dash.users': 'সক্রিয় ইউজার', 'dash.admins': '{n} জন admin', 'dash.codefmt': 'ক্রয়ের কোডের ধাঁচ', 'dash.codefmt.s': 'পদ্ধতি-সাল-আইটেম-ক্রমিক',
  'dash.recent': 'সাম্প্রতিক কাজ', 'dash.road': 'কাজের ধাপ',
  'road.1': 'পর্ব ১', 'road.1d': 'লগইন, ইউজার, সেটিংস, vendor, অডিট লগ', 'road.done': 'চালু',
  'road.2': 'পর্ব ২', 'road.2d': 'ক্রয় এন্ট্রি, ইউনিক কোড, চার পদ্ধতির ধাপ', 'road.3': 'পর্ব ৩', 'road.3d': 'সাইড উইন্ডো, কোটেশন, বাতিল ও পুনঃদরপত্র',
  'road.4': 'পর্ব ৪', 'road.4d': 'বিল ও পেমেন্ট, ড্যাশবোর্ডের হিসাব', 'road.5': 'পর্ব ৫', 'road.5d': 'সতর্কতা, রিপোর্ট, প্রিন্ট, ব্যাকআপ',

  'pur.title': 'ক্রয় (পর্ব ২-এ চালু হবে)', 'pur.body': 'এখানে আপনার ক্রয়গুলো তালিকা আকারে আসবে। নতুন ক্রয়ে আগে ধরন ও পদ্ধতি বাছতে হবে, তারপর আইটেম কোড; কোড নিজে থেকে তৈরি হবে। এন্ট্রি ইউজার শুধু নিজের ক্রয় দেখবেন, admin সবটা।',
  'pur.types': 'ক্রয়ের ধরন', 'pur.methods': 'পদ্ধতি', 'pur.code': 'কোডের ধাঁচ', 'pur.code.h': 'পদ্ধতি · সাল · আইটেম কোড · ক্রমিক নম্বর',

  'users.works': 'কাজ', 'users.assign': 'কাজ বণ্টন', 'users.allWork': 'সব কাজ', 'users.noWork': 'কাজ দেওয়া হয়নি', 'users.freeWork': '{n}টি কাজ কাউকে দেওয়া হয়নি:', 'users.now': 'এখন: {n}', 'users.nobodyElse': 'অন্য কেউ নেই', 'users.hist': 'বণ্টনের ইতিহাস', 'users.histNone': 'এখনো কোনো বদল নেই।', 'users.worksSaved': 'কাজ বণ্টন সংরক্ষিত হয়েছে।', 'users.worksHint': 'কাজ বণ্টন করলে ইউজার শুধু সেই কাজ আর নিজের আগে করা রেকর্ড দেখবেন। যাঁর বণ্টন কখনো করা হয়নি, তিনি আগের মতোই দেখবেন।', 'act.workAssign': 'কাজ বণ্টন',
  'users.note': 'ইউজারের পাসওয়ার্ড আপনি দেবেন; ইউজার নিজে পরে বদলে নিতে পারবেন।', 'users.add': 'নতুন ইউজার', 'users.you': 'আপনি', 'users.off': 'বন্ধ করুন', 'users.on': 'চালু করুন',
  'users.role': 'ভূমিকা বদলান', 'users.reset': 'পাসওয়ার্ড রিসেট', 'users.gen': 'তৈরি করুন', 'users.pwhint': 'কমপক্ষে {n} অক্ষর, অক্ষর ও সংখ্যা। ইউজারকে সরাসরি জানিয়ে দিন; পরে সে নিজে বদলে নেবে।',
  'users.needName': 'নাম লিখুন।', 'users.needEmail': 'সঠিক ইমেইল দিন।', 'users.added': 'ইউজার যোগ হয়েছে: {e}', 'users.exists': 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে।',
  'users.signupOff': 'Firebase-এ নতুন অ্যাকাউন্ট খোলা (sign-up) বন্ধ আছে। SETUP_BN.md দেখুন।',
  'users.offAsk': '{e} — অ্যাকাউন্ট বন্ধ করবেন? সে সঙ্গে সঙ্গে লগআউট হবে।', 'users.onAsk': '{e} — অ্যাকাউন্ট আবার চালু করবেন?',
  'users.roleAsk': '{e}-এর ভূমিকা বদলে "{r}" করবেন?', 'users.resetSent': 'পাসওয়ার্ড বদলের লিংক পাঠানো হয়েছে: {e}',
  'users.delAsk': '{e} — অনুমতি মুছবেন? সে আর লগইন করে কিছু দেখতে পারবে না। (তার করা কাজ ও অডিট লগ থেকে যাবে।)',
  'users.hint': 'ইউজার মুছলে তার অনুমতি যায়, কিন্তু আগের কাজ ও অডিট লগ থাকে। সাময়িক বন্ধ করতে "বন্ধ করুন" ব্যবহার করুন।',

  'set.defaults': 'সেটিংস এখনও সংরক্ষণ করা হয়নি; নিচে প্রাথমিক মান। যাচাই করে সংরক্ষণ করুন।', 'set.org': 'প্রতিষ্ঠান', 'set.org.bn': 'বাংলা নাম', 'set.org.en': 'English name',
  'set.code': 'কোড ও অর্থবছর', 'set.fy.start': 'অর্থবছর শুরুর মাস', 'set.codeyear': 'কোডের সাল', 'set.cy.cal': 'ক্যালেন্ডার সাল (২০২৬)', 'set.cy.fis': 'অর্থবছরের শুরুর সাল',
  'set.seq': 'ক্রমিক নম্বর', 'set.seq.iy': 'আইটেম কোড ও সাল ধরে (পদ্ধতি নির্বিশেষে)', 'set.seq.miy': 'পদ্ধতি, আইটেম কোড ও সাল ধরে',
  'set.code.h': 'উদাহরণ: OTM-2026-AC-003। কোড একবার তৈরি হলে আর বদলায় না, বাতিল হলেও থাকে।',
  'set.items': 'আইটেম কোড', 'set.items.h': 'কোড ২–৬টি ইংরেজি অক্ষর বা সংখ্যা (যেমন AC, GEN, CCTV)। ইউজার এন্ট্রির সময় এই তালিকা থেকে বাছবে। ব্যবহার হয়ে গেলে কোড মুছার বদলে "চালু" টিক তুলে দিন।',
  'set.items.code': 'কোড', 'set.items.on': 'চালু', 'set.items.add': 'নতুন কোড',
  'set.limits': 'টাকার সীমা (PPR 2025 অনুযায়ী)', 'set.limits.warn': 'এই সংখ্যাগুলো সরকারি গেজেট থেকে যাচাই করা নয়। PPR 2025 বা ব্যাংকের নীতি দেখে ঠিক করুন, তারপর "যাচাই করা" টিক দিন।',
  'set.limit.none': 'বসানো হয়নি', 'set.limit.ok': 'যাচাই করা', 'set.limit.otm': 'OTM = LTM-এর সীমার ওপরে', 'set.limits.h': 'সীমা মানে ওই ধরনের ক্রয়ে ওই পদ্ধতিতে সর্বোচ্চ কত টাকা পর্যন্ত কেনা যায়। সীমা পেরোলে এন্ট্রির সময় সতর্কতা আসবে।',
  'set.err.code': 'কোড ২–৬টি ইংরেজি বড় অক্ষর বা সংখ্যার হতে হবে।', 'set.err.dup': 'কোড {c} দুইবার আছে।', 'set.err.name': 'কোড {c}-এর অন্তত একটি নাম দিন।', 'set.err.none': 'অন্তত একটি আইটেম কোড দরকার।',
  'set.err.num': 'টাকার সীমা শূন্য বা তার বেশি সংখ্যা হতে হবে।', 'set.err.order': '{ty}: Direct ≤ RFQ ≤ LTM হতে হবে।',

  'v.search': 'নাম, কোড বা ফোন খুঁজুন', 'v.allcats': 'সব ক্যাটেগরি', 'v.allst': 'সব অবস্থা', 'v.woman': 'মহিলা উদ্যোক্তা', 'v.import': 'পুরোনো তালিকা আমদানি', 'v.add': 'নতুন vendor',
  'v.code': 'কোড', 'v.area': 'এলাকা', 'v.cats': 'ক্যাটেগরি', 'v.count': '{n} / {m}', 'v.address': 'ঠিকানা', 'v.contact': 'যোগাযোগকারী', 'v.edit': 'vendor সম্পাদনা',
  'v.cats.max': 'সর্বোচ্চ ১২টি', 'v.nocats': 'ক্যাটেগরি তালিকা এখনও আমদানি করা হয়নি।', 'v.pendingNote': 'আপনার যোগ করা vendor admin অনুমোদন দিলে চালু হবে।',
  'v.approve': 'অনুমোদন দিন', 'v.err.name': 'vendor-এর নাম দিন।', 'v.err.cats': 'ক্যাটেগরি ১২টির বেশি হবে না।', 'v.dup': '"{n}" নামে একই ধরনের vendor আগেই আছে। তবু যোগ করবেন?',
  'v.sentPending': 'vendor যোগ হয়েছে; admin অনুমোদন দিলে চালু হবে।',
  'v.empty.admin': 'vendor তালিকা এখনও খালি। "পুরোনো তালিকা আমদানি" দিয়ে আপনার vendors.json ও categories.json ফাইল আমদানি করুন।', 'v.empty.user': 'vendor তালিকা এখনও খালি। admin আমদানি করার পর দেখা যাবে।',
  'v.import.h': 'আপনার আগের vendor সফটওয়্যারের vendors.json (ও চাইলে categories.json) বেছে নিন। ফাইল থেকে ছেঁটে-যাচাই করে শুধু নতুনগুলো যোগ হবে, আগে থাকা vendor বদলাবে না।',
  'v.optional': 'ঐচ্ছিক', 'v.import.check': 'যাচাই করুন', 'v.import.run': 'আমদানি করুন', 'v.import.bad': 'ফাইল পড়া যায়নি।', 'v.import.done': '{n}টি vendor আমদানি হয়েছে।',
  'v.import.sum': 'নতুন vendor {n}টি, বাদ (আগেই আছে বা ভুল) {s}টি, ক্যাটেগরি {c}টি।',

  'aud.allact': 'সব কাজ', 'aud.immut': 'লগ বদলানো বা মুছা যায় না।', 'aud.when': 'কখন', 'aud.who': 'কে', 'aud.what': 'কী', 'aud.ref': 'রেফারেন্স', 'aud.detail': 'বিবরণ', 'aud.more': 'আরও দেখুন',
  'act.login': 'লগইন', 'act.logout': 'লগআউট', 'act.pwChange': 'পাসওয়ার্ড বদল', 'act.userAdd': 'ইউজার যোগ', 'act.userOff': 'ইউজার বন্ধ', 'act.userOn': 'ইউজার চালু', 'act.userRole': 'ভূমিকা বদল',
  'act.userReset': 'পাসওয়ার্ড রিসেট', 'act.userDel': 'ইউজার মুছা', 'act.settingsSave': 'সেটিংস সংরক্ষণ', 'act.vendorAdd': 'vendor যোগ', 'act.vendorEdit': 'vendor সম্পাদনা',
  'act.vendorApprove': 'vendor অনুমোদন', 'act.vendorImport': 'vendor আমদানি',

  'about.en': 'Procurement Tracker', 'about.ver': 'সংস্করণ', 'about.purpose': 'ক্রয়, দরপত্র ও বিক্রেতার বিলের হিসাব রাখার সফটওয়্যার। প্রতিটি ক্রয়ের আলাদা কোড, ধাপ ও অডিট থাকে।',
  'about.f1': 'চার পদ্ধতি: Direct, RFQ, LTM, OTM', 'about.f2': 'ক্রয়ের ধরন: কাজ, পণ্য, ভৌতসেবা', 'about.f3': 'ইউজার শুধু নিজের এন্ট্রি দেখে; admin সব দেখে ও বাতিল করে',
  'about.f4': 'অডিট লগ: কে, কখন, কী করল', 'about.f5': 'বাংলা ও English, গাঢ়/হালকা রং',
  'about.dev': 'ডেভেলপার', 'about.sec': 'নিরাপত্তা', 'about.sec.d': 'লগইন ছাড়া কিছু দেখা যায় না। কে কী দেখবে বা করবে তা Firebase-এর নিয়মে ডেটাবেস স্তরেই আটকানো। অডিট লগ বদলানো যায় না। কিছুক্ষণ নিষ্ক্রিয় থাকলে নিজে থেকে লগআউট।',
  'about.tech': 'প্রযুক্তি', 'about.tech.d': 'GitHub Pages-এ কোড, Firebase-এ লগইন ও ডেটা। সংস্করণ ও পরিবর্তনের ইতিহাস পরে এখানে যোগ হবে।',
};

export const EN = {
  'app.name': 'Procurement Tracker', loading: 'Loading…', empty: 'Nothing found.', saved: 'Saved',
  'u.lakh': 'lakh', 'u.crore': 'crore',
  'btn.cancel': 'Cancel', 'btn.save': 'Save', 'btn.close': 'Close', 'btn.ok': 'OK', 'btn.delete': 'Delete', 'btn.edit': 'Edit',
  'btn.create': 'Create', 'btn.reset': 'Discard changes', 'btn.password': 'Password', 'btn.logout': 'Sign out', 'btn.theme': 'Dark / light',
  'confirm.title': 'Please confirm',
  'err.fatal': 'Could not start the app. Check your internet connection and try again.', 'err.load': 'Could not load this page.', 'err.act': 'That did not work.',
  'setup.msg': 'The Firebase settings have not been added yet. Put the firebaseConfig values into js/config.js.',

  'login.sub': 'Purchases, tenders and bills. Sign in to continue.', 'login.email': 'Email', 'login.password': 'Password', 'login.go': 'Sign in', 'login.forgot': 'Forgot password?',
  'login.bad': 'Email or password is incorrect.', 'login.many': 'Too many wrong attempts. Try again in a while.', 'login.net': 'Could not reach the internet.',
  'login.disabled': 'This account is disabled.', 'login.fail': 'Could not sign in.', 'login.needEmail': 'Type your email in the field above first.',
  'login.resetSent': 'If that email is registered, a password reset link has been sent.', 'login.noAccess': 'This account is not allowed into this app. Contact the admin.',
  'login.inactive': 'Your account has been turned off.', 'login.idle': 'You were signed out for safety after a long time without activity.',

  'nav.dash': 'Dashboard', 'nav.purchases': 'Purchase history', 'nav.vendors': 'Vendors', 'nav.audit': 'Audit log', 'nav.users': 'Users', 'nav.settings': 'Settings',
  'nav.about': 'About', 'nav.soon': 'soon', 'nav.g1': 'PURCHASE & SERVICE', 'nav.g2': 'LISTS', 'nav.g3': 'REPORTS & ACCOUNTS', 'nav.admin': 'ADMIN', 'nav.more': 'MORE',
  'role.admin': 'Master admin', 'role.user': 'Entry user',
  'type.works': 'Works', 'type.goods': 'Goods', 'type.physical': 'Physical service',
  'st.active': 'Active', 'st.inactive': 'Inactive', 'st.pending': 'Pending', 'st.approved': 'Approved',
  'f.name': 'Name', 'f.nameBn': 'Bangla name', 'f.nameEn': 'English name', 'f.email': 'Email', 'f.role': 'Role', 'f.status': 'Status', 'f.updated': 'Last change', 'f.password': 'Password', 'f.phone': 'Phone',

  'pw.title': 'Change password', 'pw.cur': 'Current password', 'pw.new': 'New password', 'pw.new2': 'New password again',
  'pw.rule': 'Password must be at least {n} characters with both letters and digits.', 'pw.mismatch': 'The two new passwords do not match.', 'pw.done': 'Password changed.', 'pw.wrong': 'Current password is incorrect.',

  'dash.hello': 'Welcome, {name}', 'dash.todo': 'To do first (visible to admin only):', 'dash.phase2': 'Coming in phase 2',
  'dash.w.defaults': 'Settings have not been saved yet; starter values are shown. Open Settings, review the item codes and limits, then save.',
  'dash.w.blank': '{n} amount limits are not set (Settings → Amount limits).', 'dash.w.unver': '{n} limits are marked "not verified". Confirm them against PPR 2025 or your bank policy.',
  'dash.w.pending': '{n} new vendors are waiting for approval.', 'dash.vendors': 'Approved vendors', 'dash.pending': '{n} pending', 'dash.itemcodes': 'Item codes',
  'dash.users': 'Active users', 'dash.admins': '{n} admin(s)', 'dash.codefmt': 'Purchase code format', 'dash.codefmt.s': 'method-year-item-serial',
  'dash.recent': 'Recent activity', 'dash.road': 'Build phases',
  'road.1': 'Phase 1', 'road.1d': 'sign-in, users, settings, vendors, audit log', 'road.done': 'live',
  'road.2': 'Phase 2', 'road.2d': 'purchase entry, unique code, stages for the four methods', 'road.3': 'Phase 3', 'road.3d': 'side window, quotations, cancel and re-tender',
  'road.4': 'Phase 4', 'road.4d': 'bills and payment, dashboard figures', 'road.5': 'Phase 5', 'road.5d': 'alerts, reports, print, backup',

  'pur.title': 'Purchases (live in phase 2)', 'pur.body': 'Your purchases will be listed here. A new purchase starts with type and method, then the item code; the code is generated automatically. Entry users see only their own purchases; the admin sees all.',
  'pur.types': 'Procurement type', 'pur.methods': 'Method', 'pur.code': 'Code pattern', 'pur.code.h': 'method · year · item code · serial number',

  'users.works': 'Work', 'users.assign': 'Assign work', 'users.allWork': 'All work', 'users.noWork': 'No work assigned', 'users.freeWork': '{n} work types are not assigned:', 'users.now': 'Now: {n}', 'users.nobodyElse': 'Nobody else', 'users.hist': 'Assignment history', 'users.histNone': 'No changes yet.', 'users.worksSaved': 'Work assignment saved.', 'users.worksHint': 'An assigned user sees only that work and their own earlier records. A user never assigned sees what they saw before.', 'act.workAssign': 'Work assignment',
  'users.note': 'You set each user\'s password; users can change it themselves later.', 'users.add': 'New user', 'users.you': 'you', 'users.off': 'Turn off', 'users.on': 'Turn on',
  'users.role': 'Change role', 'users.reset': 'Reset password', 'users.gen': 'Generate', 'users.pwhint': 'At least {n} characters, letters and digits. Tell the user directly; they can change it later.',
  'users.needName': 'Enter a name.', 'users.needEmail': 'Enter a valid email.', 'users.added': 'User added: {e}', 'users.exists': 'An account with this email already exists.',
  'users.signupOff': 'Sign-up is turned off in Firebase. See SETUP_BN.md.',
  'users.offAsk': '{e} — turn this account off? They will be signed out immediately.', 'users.onAsk': '{e} — turn this account back on?',
  'users.roleAsk': 'Change the role of {e} to "{r}"?', 'users.resetSent': 'Password reset link sent: {e}',
  'users.delAsk': '{e} — remove access? They can no longer sign in and see anything. (Their past work and audit entries stay.)',
  'users.hint': 'Deleting a user removes their access but keeps past work and the audit log. To pause someone, use "Turn off".',

  'set.defaults': 'Settings have not been saved yet; starter values are shown below. Review and save.', 'set.org': 'Organisation', 'set.org.bn': 'বাংলা নাম', 'set.org.en': 'English name',
  'set.code': 'Code and fiscal year', 'set.fy.start': 'Fiscal year starts in', 'set.codeyear': 'Year in the code', 'set.cy.cal': 'Calendar year (2026)', 'set.cy.fis': 'Starting year of the fiscal year',
  'set.seq': 'Serial number', 'set.seq.iy': 'Per item code and year (any method)', 'set.seq.miy': 'Per method, item code and year',
  'set.code.h': 'Example: OTM-2026-AC-003. A code never changes once created, even if the purchase is cancelled.',
  'set.items': 'Item codes', 'set.items.h': '2–6 letters or digits (e.g. AC, GEN, CCTV). Users pick from this list when entering a purchase. Once a code is in use, untick "On" instead of deleting it.',
  'set.items.code': 'Code', 'set.items.on': 'On', 'set.items.add': 'New code',
  'set.limits': 'Amount limits (per PPR 2025)', 'set.limits.warn': 'These figures are not verified against the official gazette. Check PPR 2025 or your bank policy, then tick "Verified".',
  'set.limit.none': 'not set', 'set.limit.ok': 'Verified', 'set.limit.otm': 'OTM = above the LTM limit', 'set.limits.h': 'A limit is the highest amount that can be bought by that method for that type. Entering a purchase above it shows a warning.',
  'set.err.code': 'A code must be 2–6 capital letters or digits.', 'set.err.dup': 'Code {c} appears twice.', 'set.err.name': 'Give code {c} at least one name.', 'set.err.none': 'At least one item code is needed.',
  'set.err.num': 'Limits must be zero or a positive number.', 'set.err.order': '{ty}: Direct ≤ RFQ ≤ LTM is required.',

  'v.search': 'Search name, code or phone', 'v.allcats': 'All categories', 'v.allst': 'All statuses', 'v.woman': 'Woman entrepreneur', 'v.import': 'Import old list', 'v.add': 'New vendor',
  'v.code': 'Code', 'v.area': 'Area', 'v.cats': 'Categories', 'v.count': '{n} of {m}', 'v.address': 'Address', 'v.contact': 'Contact person', 'v.edit': 'Edit vendor',
  'v.cats.max': 'up to 12', 'v.nocats': 'The category list has not been imported yet.', 'v.pendingNote': 'A vendor you add goes live after the admin approves it.',
  'v.approve': 'Approve', 'v.err.name': 'Enter the vendor name.', 'v.err.cats': 'No more than 12 categories.', 'v.dup': 'A similar vendor "{n}" already exists. Add anyway?',
  'v.sentPending': 'Vendor added; it goes live once the admin approves.',
  'v.empty.admin': 'The vendor list is empty. Use "Import old list" and choose your vendors.json and categories.json files.', 'v.empty.user': 'The vendor list is empty. It will appear after the admin imports it.',
  'v.import.h': 'Choose vendors.json (and optionally categories.json) from your earlier vendor software. The files are trimmed and checked; only new vendors are added and existing ones are not changed.',
  'v.optional': 'optional', 'v.import.check': 'Check', 'v.import.run': 'Import', 'v.import.bad': 'Could not read the file.', 'v.import.done': '{n} vendors imported.',
  'v.import.sum': 'New vendors {n}, skipped (already present or invalid) {s}, categories {c}.',

  'aud.allact': 'All actions', 'aud.immut': 'The log cannot be edited or deleted.', 'aud.when': 'When', 'aud.who': 'Who', 'aud.what': 'What', 'aud.ref': 'Reference', 'aud.detail': 'Detail', 'aud.more': 'Show more',
  'act.login': 'Sign in', 'act.logout': 'Sign out', 'act.pwChange': 'Password change', 'act.userAdd': 'User added', 'act.userOff': 'User turned off', 'act.userOn': 'User turned on', 'act.userRole': 'Role change',
  'act.userReset': 'Password reset', 'act.userDel': 'User removed', 'act.settingsSave': 'Settings saved', 'act.vendorAdd': 'Vendor added', 'act.vendorEdit': 'Vendor edited',
  'act.vendorApprove': 'Vendor approved', 'act.vendorImport': 'Vendor import',

  'about.en': 'ক্রয় ট্র্যাকার', 'about.ver': 'Version', 'about.purpose': 'Software to keep track of purchases, tenders and vendor bills. Every purchase has its own code, stages and audit trail.',
  'about.f1': 'Four methods: Direct, RFQ, LTM, OTM', 'about.f2': 'Procurement types: works, goods, physical services', 'about.f3': 'Users see only their own entries; the admin sees all and cancels',
  'about.f4': 'Audit log: who did what and when', 'about.f5': 'Bangla and English, dark and light themes',
  'about.dev': 'Developer', 'about.sec': 'Security', 'about.sec.d': 'Nothing can be seen without signing in. Who may see or do what is enforced by Firebase rules at the database itself. The audit log cannot be changed. You are signed out automatically after a period of inactivity.',
  'about.tech': 'Technology', 'about.tech.d': 'Code on GitHub Pages; sign-in and data in Firebase. Version and change history will be added here later.',
};

import {BN2, EN2} from './i18n-pur.js';
Object.assign(BN, BN2);
Object.assign(EN, EN2);
import {BN3, EN3} from './i18n-doc.js';
Object.assign(BN, BN3);
Object.assign(EN, EN3);
