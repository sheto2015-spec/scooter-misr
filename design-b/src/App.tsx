import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ButtonLink, CloseButton, Closing, CopyButton, FileButton, FileCard, TextField } from '@instinct/files';
import { CATEGORIES, ITEMS, type Item } from './items';
import { CLASSES, CLASS_COUNT, CLASS_FIT } from './classes';
import logo from './photos/logo.png';

const WHATSAPP = '201091862828';
const PAGE = 24;
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

const NEWEST = [...ITEMS].sort((a, b) => b.n - a.n).slice(0, 15);
const NEWEST_IDS = new Set(NEWEST.map((item) => item.n));

const money = (value: number) => value.toLocaleString('en-US');

const SHIP_OPTIONS = [
    { id: 'post', label: 'البريد المصري — ١٠٠ لـ ١٥٠ حسب الوزن' },
    { id: 'argent', label: 'أرجنت — العميل بيدفع للمندوب' },
    { id: 'bus', label: 'موقف العبود / السلام — ١٠٠ للمندوب + العميل بيحاسب السواق عند الوصول' },
];

function normalize(text: string) {
    return text
        .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
        .replace(/[أإآ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .toLowerCase()
        .trim();
}

type Line = { item: Item; qty: number };

function orderText(lines: Line[], name: string, note: string, ship: string) {
    const out = ['*طلب جديد — اسكوتر مصر (سعر خاص للجملة)*'];
    if (name.trim()) out.push(`العميل: ${name.trim()}`);
    if (note.trim()) out.push(`ملاحظات / العنوان: ${note.trim()}`);
    out.push('--------------------------------');
    let totalQty = 0;
    let totalPrice = 0;
    lines.forEach((line, index) => {
        const sub = line.qty * line.item.price;
        totalQty += line.qty;
        totalPrice += sub;
        out.push(`${index + 1}. *#${line.item.n}* | ${line.item.name}`);
        out.push(`   الكمية: ${line.qty} × ${money(line.item.price)} = ${money(sub)} ج.م`);
    });
    out.push('--------------------------------');
    if (ship) out.push(`*الشحن:* ${ship}`);
    out.push(`*إجمالي القطع:* ${totalQty}`);
    out.push(`*الإجمالي الكلي:* ${money(totalPrice)} ج.م`);
    return out.join('\n');
}

function useDialog() {
    const ref = useRef<HTMLDialogElement | null>(null);
    const open = () => {
        const node = ref.current;
        if (node && !node.open) node.showModal();
    };
    const close = () => {
        const node = ref.current;
        if (node && node.open) node.close();
    };
    return { ref, open, close };
}

function CartBar(props: { count: number; total: number; onOpen: () => void }) {
    const { count, total, onOpen } = props;
    if (count === 0) {
        return <p className="sm-cartbar-empty">السلة فاضية — دوس <b>+</b> على القطعة اللي عايزها</p>;
    }
    return <button type="button" className="sm-cartbar" onClick={onOpen}>
        <span className="sm-cartbar-badge">{count}</span>
        <span className="sm-cartbar-label">السلة</span>
        <span className="sm-cartbar-total"><bdi>{money(total)}</bdi> ج.م</span>
        <span className="sm-cartbar-go">راجع</span>
    </button>;
}

export function App() {
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('ALL');
    const [watt, setWatt] = useState('');
    const [shown, setShown] = useState(PAGE);
    const [cart, setCart] = useState<Record<number, number>>({});
    const [customer, setCustomer] = useState('');
    const [note, setNote] = useState('');
    const [ship, setShip] = useState(SHIP_OPTIONS[0].id);
    const [selected, setSelected] = useState<Item | null>(null);
    const [pickQty, setPickQty] = useState(1);
    const [flash, setFlash] = useState<number | null>(null);

    const detail = useDialog();
    const basket = useDialog();

    const filtered = useMemo(() => {
        const q = normalize(query);
        return ITEMS.filter((item) => {
            if (category !== 'ALL' && item.cat !== category) return false;
            if (watt && !(CLASS_FIT[item.n] || []).includes(watt)) return false;
            if (!q) return true;
            return normalize(item.name).includes(q) || normalize(item.code).includes(q) || String(item.n) === q;
        });
    }, [query, category, watt]);

    const visible = filtered.slice(0, shown);

    const lines: Line[] = useMemo(
        () => Object.entries(cart)
            .map(([id, qty]) => ({ item: ITEMS.find((item) => item.n === Number(id))!, qty }))
            .filter((line) => line.item && line.qty > 0),
        [cart],
    );
    const count = lines.reduce((sum, line) => sum + line.qty, 0);
    const total = lines.reduce((sum, line) => sum + line.qty * line.item.price, 0);

    useEffect(() => {
        if (flash === null) return;
        const timer = window.setTimeout(() => setFlash(null), 1400);
        return () => window.clearTimeout(timer);
    }, [flash]);

    const add = (n: number, qty = 1) => {
        setCart((prev) => ({ ...prev, [n]: (prev[n] || 0) + qty }));
        setFlash(n);
    };
    const setQty = (n: number, qty: number) => {
        setCart((prev) => {
            const next = { ...prev };
            if (qty <= 0) delete next[n];
            else next[n] = qty;
            return next;
        });
    };

    const openItem = (item: Item) => {
        setSelected(item);
        setPickQty(1);
        detail.open();
    };

    const changeCategory = (next: string) => {
        setCategory(next);
        setShown(PAGE);
    };
    const changeQuery = (next: string) => {
        setQuery(next);
        setShown(PAGE);
    };
    const changeWatt = (next: string) => {
        setWatt(next);
        setShown(PAGE);
    };
    const wattLabel = (CLASSES.find((c) => c.id === watt) || { title: '' }).title;

    const text = orderText(lines, customer, note, (SHIP_OPTIONS.find((opt) => opt.id === ship) || SHIP_OPTIONS[0]).label);
    const waUrl = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

    return <FileCard dir="rtl" lang="ar"><div className="sm-root">
        <header className="sm-hero">
            <div className="sm-hero-top">
                <img className="sm-logo" src={logo} alt="شعار اسكوتر مصر" width={52} height={52} />
                <div className="sm-brand">
                    <span className="sm-brand-name">اسكوتر مصر</span>
                    <span className="sm-brand-latin">SCOOTER MISR</span>
                </div>
                <span className="sm-stamp">سعر خاص للجملة</span>
            </div>
            <div className="sm-search">
            <label className="sm-search-label" htmlFor="sm-q">ابحث بالاسم أو الكود</label>
            <div className="sm-search-box">
                <span className="sm-search-icon" aria-hidden="true">⌕</span>
                <input
                    id="sm-q"
                    className="sm-input"
                    type="search"
                    inputMode="search"
                    placeholder="شاحن، كنترول، 122"
                    value={query}
                    onChange={(event) => changeQuery(event.target.value)}
                />
                {query && <button type="button" className="sm-search-clear" onClick={() => changeQuery('')} aria-label="امسح البحث">×</button>}
            </div>
        </div>
            <div className="sm-model">
                <span className="sm-model-label" id="sm-watt-label">اختار فئة سكوترك</span>
                <div className="sm-model-row" role="group" aria-labelledby="sm-watt-label">
                    {CLASSES.map((c) => <button
                        type="button"
                        key={c.id}
                        className={watt === c.id ? 'sm-mchip sm-mchip-on' : 'sm-mchip'}
                        aria-pressed={watt === c.id}
                        onClick={() => changeWatt(c.id === watt ? '' : c.id)}
                    >
                        {c.title} <span className="sm-mchip-n">{CLASS_COUNT[c.id]}</span>
                    </button>)}
                </div>
            </div>
            <div className="sm-hero-meta">
                <a className="sm-meta-item" href={`https://wa.me/${WHATSAPP}`}>واتساب <bdi>01091862828</bdi></a>
                <span className="sm-meta-item">شارع الرشاح — الخصوص</span>
                <span className="sm-meta-item">بنشحن لكل محافظات مصر</span>
            </div>
        </header>

        <CartBar count={count} total={total} onOpen={basket.open} />

        {watt && <div className="sm-fitbar">
            <span>بتشوف <b>{filtered.length}</b> قطعة بفئة <b>{wattLabel}</b></span>
            <button type="button" className="sm-fitbar-clear" onClick={() => changeWatt('')}>اعرض كل القطع</button>
        </div>}


        <nav className="sm-chips" aria-label="التصنيفات">
            <button type="button" className={category === 'ALL' ? 'sm-chip sm-chip-on' : 'sm-chip'} onClick={() => changeCategory('ALL')}>
                الكل <span className="sm-chip-n">{ITEMS.length}</span>
            </button>
            {CATEGORIES.map((name) => {
                const size = ITEMS.filter((item) => item.cat === name).length;
                return <button
                    type="button"
                    key={name}
                    className={category === name ? 'sm-chip sm-chip-on' : 'sm-chip'}
                    onClick={() => changeCategory(name)}
                >
                    {name} <span className="sm-chip-n">{size}</span>
                </button>;
            })}
        </nav>

        {!watt && category === 'ALL' && !query && <section className="sm-section" aria-label="وصل حديثاً">
            <div className="sm-sec-head">
                <h2 className="sm-sec-title">وصل حديثاً</h2>
                <span className="sm-sec-sub">آخر 15 صنف</span>
            </div>
            <div className="sm-strip">
                {NEWEST.map((item) => <div className="sm-mini" key={item.n}>
                    <button type="button" className="sm-mini-open" onClick={() => openItem(item)} aria-label={`${item.name} — تفاصيل`}>
                        <img src={item.photo.src} alt={item.photo.alt} loading="lazy" decoding="async" />
                    </button>
                    <span className="sm-mini-name">{item.name}</span>
                    <div className="sm-mini-foot">
                        <span className="sm-mini-price"><bdi>{money(item.price)}</bdi> ج.م</span>
                        <button type="button" className="sm-add sm-add-sm" onClick={() => add(item.n)} aria-label={`ضيف ${item.name} للسلة`}>
                            {flash === item.n ? '✓' : '+'}
                        </button>
                    </div>
                </div>)}
            </div>
        </section>}

        <section className="sm-section" aria-label="الكتالوج">
            <div className="sm-sec-head">
                <h2 className="sm-sec-title">{watt ? `قطع فئة ${wattLabel}` : category === 'ALL' ? 'كل القطع' : category}</h2>
                <span className="sm-sec-sub">المعروض: {visible.length} من {filtered.length}</span>
            </div>

            {filtered.length === 0 && <p className="sm-empty">مفيش قطعة بالاسم ده. جرّب كلمة تانية أو اختار تصنيف.</p>}

            <div className="sm-grid">
                {visible.map((item) => <div className="sm-tile" key={item.n}>
                    <button type="button" className="sm-tile-open" onClick={() => openItem(item)} aria-label={`${item.name} — تفاصيل`}>
                        <span className="sm-tile-frame">
                            <img src={item.photo.src} alt={item.photo.alt} loading="lazy" decoding="async" width={360} height={400} />
                            {NEWEST_IDS.has(item.n) && <span className="sm-badge">جديد</span>}
                            {cart[item.n] > 0 && <span className="sm-incart" aria-label={`في السلة ${cart[item.n]}`}>{cart[item.n]}</span>}
                        </span>
                        <span className="sm-tile-code"><bdi>{item.code}</bdi></span>
                        <span className="sm-tile-name">{item.name}</span>
                    </button>
                    <div className="sm-tile-foot">
                        <span className="sm-tile-price"><bdi>{money(item.price)}</bdi> <span className="sm-cur">ج.م</span></span>
                        <button type="button" className="sm-add" onClick={() => add(item.n)} aria-label={`ضيف ${item.name} للسلة`}>
                            {flash === item.n ? '✓' : '+'}
                        </button>
                    </div>
                </div>)}
            </div>

            {shown < filtered.length && <button type="button" className="sm-more" onClick={() => setShown(shown + PAGE)}>
                اعرض المزيد · باقي {filtered.length - shown}
            </button>}
        </section>

        {count > 0 && <CartBar count={count} total={total} onOpen={basket.open} />}

        <div className="sm-help">
            <h2 className="sm-sec-title">إزاي تطلب</h2>
            <ol className="sm-steps">
                <li>اختار القطعة واضغط +</li>
                <li>راجع السلة وحدّد الكمية</li>
                <li>ابعت الطلب على واتساب</li>
            </ol>
            <p className="sm-help-line">الطلب بيتبعت على واتساب المحل <bdi>01091862828</bdi>، والشحن بيتحدد حسب العنوان.</p>
        </div>

        <Closing>الأسعار والأصناف محدّثة بتاريخ 11 ديسمبر 2026.</Closing>

        <dialog ref={detail.ref} className="sm-dialog sm-dialog-item" onClose={() => setSelected(null)}>
            {selected && <div className="sm-sheet">
                <CloseButton onClick={detail.close} />
                <img className="sm-sheet-photo" src={selected.photo.src} alt={selected.photo.alt} />
                <div className="sm-sheet-body">
                    <span className="sm-sheet-code"><bdi>{selected.code}</bdi> · {selected.cat}</span>
                    <h2 className="sm-sheet-name">{selected.name}</h2>
                    {selected.desc && <p className="sm-sheet-desc">{selected.desc}</p>}
                    <div className="sm-sheet-buy">
                        <p className="sm-sheet-price"><bdi>{money(selected.price)}</bdi> <span className="sm-cur">ج.م</span></p>
                        <div className="sm-qty">
                            <button type="button" className="sm-qty-btn" onClick={() => setPickQty(Math.max(1, pickQty - 1))} aria-label="قلل الكمية">−</button>
                            <span className="sm-qty-n">{pickQty}</span>
                            <button type="button" className="sm-qty-btn" onClick={() => setPickQty(pickQty + 1)} aria-label="زود الكمية">+</button>
                        </div>
                    </div>
                    <FileButton variant="primary" onClick={() => { add(selected.n, pickQty); detail.close(); }}>
                        ضيف للسلة · <bdi>{money(selected.price * pickQty)}</bdi> ج.م
                    </FileButton>
                </div>
            </div>}
        </dialog>

        <dialog ref={basket.ref} className="sm-dialog sm-dialog-cart">
            <div className="sm-sheet">
                <CloseButton onClick={basket.close} />
                <div className="sm-sheet-body">
                    <h2 className="sm-sheet-title">السلة</h2>
                    {lines.length === 0 && <p className="sm-empty">السلة فاضية. اختار قطعة من الكتالوج.</p>}
                    {lines.map((line) => <div className="sm-line" key={line.item.n}>
                        <img className="sm-line-photo" src={line.item.photo.src} alt={line.item.photo.alt} />
                        <div className="sm-line-main">
                            <span className="sm-line-name">{line.item.name}</span>
                            <span className="sm-line-code"><bdi>{line.item.code}</bdi> · <bdi>{money(line.item.price)}</bdi> ج.م</span>
                            <div className="sm-line-controls">
                                <div className="sm-qty sm-qty-sm">
                                    <button type="button" className="sm-qty-btn" onClick={() => setQty(line.item.n, line.qty - 1)} aria-label="قلل">−</button>
                                    <span className="sm-qty-n">{line.qty}</span>
                                    <button type="button" className="sm-qty-btn" onClick={() => setQty(line.item.n, line.qty + 1)} aria-label="زود">+</button>
                                </div>
                                <span className="sm-line-sub"><bdi>{money(line.qty * line.item.price)}</bdi> ج.م</span>
                                <button type="button" className="sm-line-del" onClick={() => setQty(line.item.n, 0)}>حذف</button>
                            </div>
                        </div>
                    </div>)}
                    {lines.length > 0 && <>
                        <div className="sm-total">
                            <span>الإجمالي</span>
                            <strong><bdi>{money(total)}</bdi> ج.م</strong>
                        </div>
                        <div className="sm-ship">
                            <p className="sm-ship-note">الشحن على العميل</p>
                            <div className="sm-ship-opts" role="radiogroup" aria-label="طريقة الشحن">
                                {SHIP_OPTIONS.map((opt) => <label key={opt.id} className={ship === opt.id ? 'sm-ship-opt is-on' : 'sm-ship-opt'}>
                                    <input type="radio" name="sm-ship" value={opt.id} checked={ship === opt.id} onChange={() => setShip(opt.id)} />
                                    <span>{opt.label}</span>
                                </label>)}
                            </div>
                        </div>
                        <div className="sm-fields">
                            <TextField label="اسمك" value={customer} onChange={setCustomer} />
                            <TextField label="العنوان أو ملاحظات" value={note} onChange={setNote} />
                        </div>
                        <div className="sm-cart-cta"><ButtonLink href={waUrl} variant="primary">ابعت الطلب على واتساب</ButtonLink></div>
                        <div className="sm-copy"><CopyButton text={text} label="انسخ الطلب" variant="secondary" /></div>
                        <button type="button" className="sm-clear" onClick={() => setCart({})}>امسح السلة</button>
                    </>}
                </div>
            </div>
        </dialog>
    </div></FileCard>;
}
