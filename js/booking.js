// ===== მაგიდის ჯავშანი: თარიღი, საათი, WhatsApp =====
// სამუშაო საათების შეცვლისას აქ ჩაასწორეთ პირველი 6 ხაზი
(function () {
    const DAYS_OFF = [1, 2];          // დასვენების დღეები (0 = კვირა, 1 = ორშაბათი, 2 = სამშაბათი)
    const LATE_DAYS = [5, 6];         // პარასკევი და შაბათი (02:00-მდე)
    const FIRST = 16 * 60;            // პირველი ჯავშანი 16:00
    const LAST = 23 * 60;             // ბოლო ჯავშანი 23:00
    const LAST_LATE = 25 * 60;        // პარასკევ-შაბათს ბოლო ჯავშანი 01:00
    const WA_NUMBER = '995577171708'; // WhatsApp ნომერი პლუსის გარეშე

    const form = document.getElementById('bookingForm');
    if (!form) return;

    const T = document.documentElement.lang === 'en' ? {
        days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        pickTime: 'Select', night: ' (night)',
        closed: 'We are closed on Mondays and Tuesdays.', missing: 'Please choose a date and time.',
        hello: 'Hello! I would like to book a table.',
        name: 'Name', phone: 'Phone', date: 'Date', time: 'Time', guests: 'Guests',
        locale: { firstDayOfWeek: 1 }
    } : {
        days: ['კვირა', 'ორშაბათი', 'სამშაბათი', 'ოთხშაბათი', 'ხუთშაბათი', 'პარასკევი', 'შაბათი'],
        pickTime: 'აირჩიეთ', night: ' (ღამით)',
        closed: 'ორშაბათს და სამშაბათს ვისვენებთ.', missing: 'გთხოვთ, აირჩიოთ თარიღი და საათი.',
        hello: 'გამარჯობა! მსურს მაგიდის დაჯავშნა.',
        name: 'სახელი', phone: 'ტელეფონი', date: 'თარიღი', time: 'საათი', guests: 'სტუმრები',
        locale: {
            firstDayOfWeek: 1,
            weekdays: {
                shorthand: ['კვი', 'ორშ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ'],
                longhand: ['კვირა', 'ორშაბათი', 'სამშაბათი', 'ოთხშაბათი', 'ხუთშაბათი', 'პარასკევი', 'შაბათი']
            },
            months: {
                shorthand: ['იან', 'თებ', 'მარ', 'აპრ', 'მაი', 'ივნ', 'ივლ', 'აგვ', 'სექ', 'ოქტ', 'ნოე', 'დეკ'],
                longhand: ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი']
            }
        }
    };

    const dateInput = document.getElementById('bookDate');
    const timeSelect = document.getElementById('bookTime');
    const hint = document.getElementById('bookHint');
    const value = id => document.getElementById(id).value;
    const pad = n => String(n).padStart(2, '0');
    const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const weekday = date => new Date(date + 'T12:00:00').getDay();

    // მიმდინარე თარიღი და დრო თბილისის საათით
    function now() {
        const p = {};
        new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Tbilisi', year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
        }).formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
        return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
    }

    // არჩეული დღის თავისუფალი საათები (30 წუთის ბიჯით)
    function slots(date) {
        const list = [];
        if (!date) return list;
        const today = now();
        const day = weekday(date);
        if (date < today.date || DAYS_OFF.includes(day)) return list;
        const last = LATE_DAYS.includes(day) ? LAST_LATE : LAST;
        for (let m = FIRST; m <= last; m += 30) {
            if (date === today.date && m <= today.minutes) continue;
            list.push(`${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}${m >= 1440 ? T.night : ''}`);
        }
        return list;
    }

    function say(text, isError) {
        hint.textContent = text;
        hint.classList.toggle('is-error', Boolean(isError));
    }

    function fillTimes() {
        const list = slots(dateInput.value);
        timeSelect.innerHTML = '';
        timeSelect.add(new Option(list.length ? T.pickTime : '--:--', ''));
        list.forEach(t => timeSelect.add(new Option(t, t)));
        timeSelect.disabled = !list.length;
    }

    function onDate() {
        if (dateInput.value && !slots(dateInput.value).length) {
            dateInput.value = '';
            say(T.closed, true);
        } else {
            say(T.closed);
        }
        fillTimes();
    }

    if (window.flatpickr) {
        // კალენდარი: გასული და დასვენების დღეები გამორთულია
        const picker = flatpickr(dateInput, {
            locale: T.locale,
            dateFormat: 'Y-m-d',
            altInput: true,
            altFormat: 'D, j M',
            minDate: now().date,
            disable: [d => !slots(toISO(d)).length],
            disableMobile: true,
            monthSelectorType: 'static',
            onChange: onDate
        });
        picker.altInput.setAttribute('aria-label', T.date);
    } else {
        // თუ კალენდარი ვერ ჩაიტვირთა, მუშაობს ბრაუზერის სტანდარტული ველი
        dateInput.min = now().date;
        dateInput.addEventListener('change', onDate);
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        const date = dateInput.value;
        const time = timeSelect.value;
        if (!time || !slots(date).includes(time)) {
            say(T.missing, true);
            fillTimes();
            return;
        }
        const [y, m, d] = date.split('-');
        const message = [
            T.hello, '',
            `*${T.name}:* ${value('bookName')}`,
            `*${T.phone}:* ${value('bookPhone')}`,
            `*${T.date}:* ${d}.${m}.${y} (${T.days[weekday(date)]})`,
            `*${T.time}:* ${time}`,
            `*${T.guests}:* ${value('bookGuests')}`
        ].join('\n');
        window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');
    });
})();
