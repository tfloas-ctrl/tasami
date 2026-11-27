import { FileText } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { useLang } from '@/lib/i18n';
import { Link } from '@/lib/router';
import { useSettings } from '@/lib/settings';
import { useAuth } from '@/lib/auth';

type Slug = 'terms' | 'privacy' | 'risk' | 'subscription' | 'payments';

const pages: Array<{ slug: Slug; ar: string; en: string }> = [
  { slug: 'terms', ar: 'الشروط والأحكام', en: 'Terms & Conditions' },
  { slug: 'privacy', ar: 'سياسة الخصوصية', en: 'Privacy Policy' },
  { slug: 'risk', ar: 'الإفصاح عن مخاطر التداول', en: 'Trading Risk Disclosure' },
  { slug: 'subscription', ar: 'شروط الاشتراك', en: 'Subscription Terms' },
  { slug: 'payments', ar: 'سياسة الإيداع والسحب', en: 'Deposit & Withdrawal Policy' },
];

const compliance = {
  ar: 'تعمل الخصائص المالية في المنصة وفق الأنظمة واللوائح المعمول بها، وقد لا تُفعَّل بعضها إلا بعد استكمال مراجعة الامتثال.',
  en: 'Financial features of the platform operate subject to applicable laws and regulations, and some may only be enabled after a compliance review is completed.',
};

const defaults: Record<Slug, { ar: string; en: string }> = {
  terms: {
    ar: `مرحباً بك في التسامي. باستخدامك للمنصة فإنك توافق على هذه الشروط والأحكام، فيرجى قراءتها بعناية.

طبيعة الخدمة: التسامي منصة تعليمية وتقنية تقدم محتوى تعليمياً حول الأسواق المالية وأدوات تحليلية وخدمات للأعضاء. المحتوى المقدم تعليمي ولا يُعد نصيحة استثمارية أو توصية بشراء أو بيع أي أصل.

الحساب: يجب أن تكون البيانات التي تقدمها عند التسجيل صحيحة وكاملة. تخضع الحسابات الجديدة لمراجعة الإدارة، ويحق للإدارة قبول أي طلب أو رفضه أو إيقاف أي حساب عند وجود مخالفة أو اشتباه.

أمان الحساب: أنت مسؤول عن سرية بيانات الدخول الخاصة بك وعن جميع الأنشطة التي تتم من خلال حسابك. لن يطلب منك فريق التسامي كلمة المرور في أي وقت.

الاستخدام المقبول: يُمنع استخدام المنصة لأي غرض غير مشروع، أو محاولة الوصول غير المصرح به إلى الأنظمة، أو إساءة استخدام الخدمات، أو انتحال شخصية الغير.

المخاطر: التداول في الأسواق المالية ينطوي على مخاطر عالية، ولا تضمن المنصة تحقيق أي أرباح. يرجى مراجعة صفحة الإفصاح عن مخاطر التداول.

الملكية الفكرية: جميع المحتويات والتصاميم والعلامات في المنصة مملوكة للتسامي أو مرخصة لها، ولا يجوز نسخها أو إعادة نشرها دون إذن.

${compliance.ar}

التعديلات: قد نقوم بتحديث هذه الشروط من وقت لآخر، ويُعد استمرارك في استخدام المنصة بعد التحديث موافقة على الشروط المعدلة.

للاستفسارات يرجى التواصل مع فريق الدعم.`,
    en: `Welcome to TASAMI. By using the platform you agree to these terms and conditions, so please read them carefully.

Nature of the service: TASAMI is an educational and technology platform offering educational content about financial markets, analytical tools and member services. The content is educational and is not investment advice or a recommendation to buy or sell any asset.

Account: The information you provide at registration must be accurate and complete. New accounts are subject to admin review, and the administration may accept or decline any application, or suspend any account in case of a violation or suspicion.

Account security: You are responsible for keeping your login credentials confidential and for all activity carried out through your account. The TASAMI team will never ask for your password.

Acceptable use: You may not use the platform for any unlawful purpose, attempt unauthorized access to its systems, misuse the services or impersonate others.

Risk: Trading in financial markets involves high risk and the platform does not guarantee any profit. Please review the Trading Risk Disclosure page.

Intellectual property: All content, designs and marks on the platform are owned by or licensed to TASAMI and may not be copied or republished without permission.

${compliance.en}

Changes: We may update these terms from time to time. Continued use of the platform after an update constitutes acceptance of the amended terms.

For any questions, please contact the support team.`,
  },
  privacy: {
    ar: `نحترم خصوصيتك ونلتزم بحماية بياناتك الشخصية. توضح هذه السياسة البيانات التي نجمعها وكيفية استخدامها.

البيانات التي نجمعها: الاسم، البريد الإلكتروني، رقم الجوال، الدولة، تاريخ الميلاد، وبيانات الطلبات المالية التي تقدمها مثل طلبات الإيداع والسحب والإثباتات المرفقة.

كيفية استخدام البيانات: لمراجعة الحساب وتفعيله، وتقديم الخدمات، ومعالجة الطلبات، والتواصل معك بشأن حسابك، وتحسين المنصة، والوفاء بأي متطلبات نظامية.

المشاركة: لا نبيع بياناتك الشخصية. قد نشارك بيانات محدودة مع مزودي خدمات تقنية يعملون نيابة عنا ووفق ضوابط حماية مناسبة، أو عندما يتطلب النظام ذلك.

الحماية: نستخدم إجراءات تقنية وتنظيمية معقولة لحماية البيانات، مع التنبيه إلى أنه لا توجد وسيلة نقل أو تخزين إلكترونية آمنة بشكل مطلق.

الاحتفاظ: نحتفظ بالبيانات للمدة اللازمة لتقديم الخدمات والوفاء بالمتطلبات النظامية.

حقوقك: يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو حذفها في حدود ما تسمح به الأنظمة، وذلك بالتواصل مع فريق الدعم.

${compliance.ar}`,
    en: `We respect your privacy and are committed to protecting your personal data. This policy explains what data we collect and how we use it.

Data we collect: Name, email address, phone number, country, date of birth, and the financial request data you submit, such as deposit and withdrawal requests and attached proofs.

How we use data: To review and activate your account, provide services, process requests, contact you about your account, improve the platform and meet any regulatory requirements.

Sharing: We do not sell your personal data. We may share limited data with technical service providers acting on our behalf under appropriate safeguards, or where required by law.

Security: We use reasonable technical and organizational measures to protect data, while noting that no electronic transmission or storage method is completely secure.

Retention: We retain data for as long as needed to provide the services and meet regulatory requirements.

Your rights: You may request access to, correction of, or deletion of your data within the limits permitted by law by contacting the support team.

${compliance.en}`,
  },
  risk: {
    ar: `يرجى قراءة هذا الإفصاح بعناية قبل اتخاذ أي قرار يتعلق بالتداول.

التداول في الأسواق المالية — بما فيها العملات والأسهم والمؤشرات والسلع والعملات الرقمية — ينطوي على مخاطر عالية، وقد لا يكون مناسباً لجميع الأشخاص.

قد تخسر جزءاً من رأس مالك أو كامله. لا تتداول بأموال لا تستطيع تحمل خسارتها.

الأداء السابق لا يضمن النتائج المستقبلية. أي نتائج أو نماذج أداء معروضة لا تمثل بالضرورة نتائج جميع الأعضاء، وقد تكون بعضها بيانات توضيحية معلّمة بذلك.

أدوات الذكاء الاصطناعي والأدوات التحليلية ليست معصومة من الخطأ، وقد تعطي قراءات أو إشارات غير صحيحة.

الأنظمة الآلية قد تتعطل أو تتأخر أو تعمل بشكل غير متوقع بسبب أعطال تقنية أو انقطاع في الاتصال أو ظروف سوق استثنائية، وقد تتسبب في خسائر.

لا توجد أي أرباح مضمونة. أي عبارة توحي بضمان الربح لا تصدر عن التسامي.

الرافعة المالية تضاعف الأرباح والخسائر على حد سواء، وقد تؤدي إلى خسائر سريعة وكبيرة.

تقلبات الأسعار والسيولة والفجوات السعرية قد تؤدي إلى تنفيذ الأوامر بأسعار مختلفة عن المتوقعة.

جميع المحتويات في المنصة تعليمية فقط ولا تُعد نصيحة استثمارية أو مالية. ننصحك باستشارة مستشار مالي مستقل ومؤهل قبل اتخاذ أي قرار.

${compliance.ar}`,
    en: `Please read this disclosure carefully before making any trading decision.

Trading in financial markets — including currencies, stocks, indices, commodities and cryptocurrencies — involves high risk and may not be suitable for everyone.

You may lose part or all of your capital. Do not trade with money you cannot afford to lose.

Past performance does not guarantee future results. Any results or performance records shown do not necessarily represent the results of all members, and some may be demo data labeled as such.

Artificial intelligence and analytical tools are not infallible and may produce incorrect readings or signals.

Automated systems can malfunction, lag or behave unexpectedly due to technical faults, connectivity loss or exceptional market conditions, and can lose money.

No profits are guaranteed. Any statement implying guaranteed profit does not come from TASAMI.

Leverage amplifies both gains and losses and can lead to rapid and significant losses.

Price volatility, liquidity and price gaps may cause orders to be executed at prices different from those expected.

All content on the platform is for educational purposes only and is not investment or financial advice. We recommend consulting a qualified, independent financial adviser before making any decision.

${compliance.en}`,
  },
  subscription: {
    ar: `تنظم هذه الشروط الاشتراك في باقات التسامي.

الأهلية: يتاح طلب الاشتراك للأعضاء الذين تم اعتماد حساباتهم من قبل الإدارة.

الطلب والتفعيل: يُرسل طلب الاشتراك إلى الإدارة للمراجعة، ولا يُعد الاشتراك فعالاً إلا بعد اعتماده. ستصلك إشعارات بحالة الطلب.

الأسعار والمدة: تُعرض أسعار الباقات ومددها في صفحة الباقات. إذا لم يُحدد سعر باقة بعد فسيُعلن عنه قبل التفعيل.

محتوى الباقة: يمنح الاشتراك الوصول إلى الخدمات والمحتوى الموضح في الباقة فقط، ولا يتضمن أي ضمان لتحقيق أرباح أو عوائد.

الانتهاء والتجديد: ينتهي الاشتراك بانتهاء مدته ما لم يُجدَّد. قد تتغير الباقات أو مزاياها أو أسعارها مستقبلاً مع الإعلان عن ذلك.

الإيقاف: يحق للإدارة إيقاف الاشتراك عند مخالفة الشروط والأحكام.

${compliance.ar}`,
    en: `These terms govern subscriptions to TASAMI plans.

Eligibility: Subscription requests are available to members whose accounts have been approved by the administration.

Request and activation: Subscription requests are sent to the administration for review, and a subscription is only effective once approved. You will be notified of the request status.

Pricing and duration: Plan prices and durations are shown on the plans page. If a plan's price has not yet been set, it will be announced before activation.

Plan content: A subscription grants access only to the services and content described in the plan and does not include any guarantee of profit or returns.

Expiry and renewal: A subscription ends when its term expires unless renewed. Plans, their features or prices may change in the future with prior notice.

Suspension: The administration may suspend a subscription in case of a breach of the terms and conditions.

${compliance.en}`,
  },
  payments: {
    ar: `توضح هذه السياسة آلية طلبات الإيداع والسحب في المنصة.

الإيداع: تُقدَّم طلبات الإيداع عبر لوحة العضو مع إرفاق إثبات التحويل عند الطلب. تخضع جميع الطلبات لمراجعة الإدارة، ولا يُضاف أي مبلغ إلى الرصيد إلا بعد اعتماد الطلب.

السحب: تُقدَّم طلبات السحب عبر لوحة العضو مع بيانات وجهة صحيحة. تمر الطلبات بمراحل المراجعة والمعالجة، وقد تُطبق حدود دنيا أو رسوم تُعرض بوضوح قبل تقديم الطلب.

التحقق: يحق للإدارة طلب معلومات أو مستندات إضافية للتحقق من أي طلب، أو رفض الطلبات غير المكتملة أو المشتبه بها.

مدد المعالجة: تختلف مدد المعالجة حسب الطريقة وحجم الطلبات، ولا تُعد المدد المعروضة التزاماً مطلقاً.

الأمان: لا تُرسل أي أموال إلا عبر الطرق المعتمدة المعروضة داخل حسابك، ولا تشارك بيانات الدخول مع أي جهة.

${compliance.ar}`,
    en: `This policy explains how deposit and withdrawal requests work on the platform.

Deposits: Deposit requests are submitted through the member dashboard, with proof of transfer attached when requested. All requests are reviewed by the administration, and no amount is credited to the balance until the request is approved.

Withdrawals: Withdrawal requests are submitted through the member dashboard with valid destination details. Requests go through review and processing stages, and minimums or fees may apply; these are shown clearly before you submit.

Verification: The administration may request additional information or documents to verify any request, or decline incomplete or suspicious requests.

Processing times: Processing times vary by method and request volume, and displayed times are not an absolute commitment.

Security: Only send funds through the approved methods shown inside your account, and never share your login credentials with anyone.

${compliance.en}`,
  },
};

export default function LegalPage({ slug }: { slug: string }) {
  const { t, lang } = useLang();
  const { settings } = useSettings();
  const { isAdmin } = useAuth();

  const current: Slug = pages.some((page) => page.slug === slug) ? (slug as Slug) : 'terms';
  const meta = pages.find((page) => page.slug === current) ?? pages[0];
  const custom = (settings.legal?.[`${current}_${lang}`] ?? '').trim();
  const usingDefault = custom.length === 0;
  const text = usingDefault ? defaults[current][lang] : custom;
  const paragraphs = text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-ink text-snow">
      <Navbar />
      <div aria-hidden className="pointer-events-none absolute -top-40 start-[-10%] h-[520px] w-[520px] rounded-full bg-burgundy-700/20 blur-[150px]" />
      <div aria-hidden className="pointer-events-none absolute top-40 end-[-10%] h-[420px] w-[420px] rounded-full bg-indigo-700/15 blur-[150px]" />

      <main className="relative mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8 sm:pt-40">
        <div className="grid gap-10 lg:grid-cols-12">
          <aside className="lg:col-span-4 xl:col-span-3">
            <nav aria-label={t('الصفحات القانونية', 'Legal pages')} className="glass rounded-3xl p-3 lg:sticky lg:top-28">
              <p className="px-3 pb-3 pt-2 text-xs font-semibold uppercase tracking-[0.2em] text-silver-500">{t('الصفحات القانونية', 'Legal')}</p>
              <ul className="space-y-1">
                {pages.map((page) => {
                  const active = page.slug === current;
                  return (
                    <li key={page.slug}>
                      <Link
                        to={`/legal/${page.slug}`}
                        aria-current={active ? 'page' : undefined}
                        className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-sm transition ${
                          active ? 'bg-burgundy-900/50 text-snow' : 'text-silver-300 hover:bg-white/5 hover:text-snow'
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-burgundy-300' : 'bg-silver-600'}`} />
                        {t(page.ar, page.en)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>

          <article className="lg:col-span-8 xl:col-span-9">
            <span className="eyebrow">
              <FileText className="h-4 w-4" />
              {t('قانوني', 'Legal')}
            </span>
            <h1 className="mt-5 text-3xl font-light text-snow sm:text-5xl">{t(meta.ar, meta.en)}</h1>

            {usingDefault && isAdmin && (
              <p className="mt-6 inline-flex rounded-xl border border-indigo-400/25 bg-indigo-800/40 px-4 py-2 text-xs text-indigo-200">
                {t('النص الافتراضي — يمكن للإدارة تعديله', 'Default text — the administration can edit it')}
              </p>
            )}

            <div className="glass mt-10 rounded-[28px] p-6 sm:p-10">
              <div className="space-y-5 text-base leading-8 text-silver-200">
                {paragraphs.map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}
