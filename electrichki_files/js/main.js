function updateCurrentTime() {
    const now = new Date();
    const el = document.getElementById('currentTime');
    if (el) {
        el.textContent = now.toLocaleTimeString('ru-RU', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }
}

function getMinutes(date) {
    return date.getHours() * 60 + date.getMinutes();
}

function getTrainMarqueeText(train) {
    return train.stopsText || 'Остановки по всем пунктам.';
}

function getRandomPlatform() {
    const arr = [3, 4, 6];
    return arr[Math.floor(Math.random() * arr.length)];
}

function getScheduleFileName() {
    const days = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
    const now = new Date();
    return `../electrichki_files/days/data-${days[now.getDay()]}.json`;
}

async function updateSchedule() {
    try {
        const fileName = getScheduleFileName();
        const response = await fetch(fileName);
        if (!response.ok) throw new Error("HTTP " + response.status);
        const payload = await response.json();
        if (!Array.isArray(payload) || payload.length > 500) {
            throw new TypeError("Некорректный формат расписания");
        }

        // Treat local JSON fields as untrusted display data.
        let trains = payload.map(train => {
            const departureDate = new Date(train?.departureTime);
            const number = Array.isArray(train?.trainNumber)
                ? train.trainNumber.slice(0, 8).map(value => String(value).slice(0, 24))
                : String(train?.trainNumber ?? "").slice(0, 24);
            return {
                number,
                destination: String(train?.finishStationName ?? "").slice(0, 160),
                departure: Number.isNaN(departureDate.getTime())
                    ? ""
                    : departureDate.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
                platform: String(train?.arrivalStationName ?? "").slice(0, 80),
                delay: Number.isFinite(Number(train?.deviation)) ? Number(train.deviation) : null,
                stopsText: ""
            };
        }).filter(train => train.departure && train.number.length);
        
        // Фильтруем только те, что отправятся позже текущего времени
        const now = new Date();
        const nowMinutes = getMinutes(now);
        trains = trains.filter(train => {
            const [h, m] = train.departure.split(':');
            const depMinutes = parseInt(h, 10) * 60 + parseInt(m, 10);
            return depMinutes >= nowMinutes;
        });
        trains = trains.slice(0, 6);

        const tbody = document.getElementById('scheduleBody');
        if (!tbody) return;
        tbody.innerHTML = '';

        trains.forEach((train, idx) => {
            const row = document.createElement('tr');
            row.className = 'train-row';

            const numberCell = document.createElement('td');
            numberCell.className = 'train-number';
            numberCell.replaceChildren();
            const numbers = Array.isArray(train.number) ? train.number : [train.number];
            for (const number of numbers) {
                const span = document.createElement('span');
                span.textContent = String(number);
                numberCell.appendChild(span);
            }

            const destinationCell = document.createElement('td');
            destinationCell.className = 'destination';
            destinationCell.textContent = train.destination;

            const departureCell = document.createElement('td');
            departureCell.textContent = train.departure;

            const platformCell = document.createElement('td');
            platformCell.className = 'platform';
            let platform = train.arrivalStationName || train.arrivalStationLatinName || '';
            if (!platform || platform === '') {
                platform = getRandomPlatform();
            }
            platformCell.textContent = platform;

            const delayCell = document.createElement('td');
            delayCell.className = 'delay';
            delayCell.textContent = train.delay ? `+${train.delay} мин` : '';

            row.appendChild(numberCell);
            row.appendChild(destinationCell);
            row.appendChild(departureCell);
            row.appendChild(platformCell);
            row.appendChild(delayCell);

            tbody.appendChild(row);

            // Бегущая строка под поездом
            const marqueeRow = document.createElement('tr');
            marqueeRow.className = 'marquee-row-train';
            const marqueeTd = document.createElement('td');
            marqueeTd.colSpan = 5;
            marqueeTd.style.position = 'relative';

            const marqueeText = document.createElement('div');
            marqueeText.className = 'marquee-text-train';
            marqueeText.textContent = getTrainMarqueeText(train);
            marqueeText.style.animationDelay = `${Math.random() * 6}s`;

            marqueeTd.appendChild(marqueeText);
            marqueeRow.appendChild(marqueeTd);
            tbody.appendChild(marqueeRow);

            // Разделитель, если не последний поезд
            if (idx < trains.length - 1) {
                const dividerRow = document.createElement('tr');
                dividerRow.className = 'divider-row';
                const dividerTd = document.createElement('td');
                dividerTd.colSpan = 5;
                dividerRow.appendChild(dividerTd);
                tbody.appendChild(dividerRow);
            }
        });
    } catch (error) {
        console.error('Ошибка при обновлении расписания:', error);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    updateCurrentTime();
    setInterval(updateCurrentTime, 1000);
    updateSchedule();
    setInterval(updateSchedule, 90000);
    // Устанавливаем случайный путь (2 или 5)
    const randomTrack = Math.random() < 0.5 ? 2 : 5;
    const trackElem = document.getElementById('randomTrack');
    if (trackElem) trackElem.textContent = randomTrack;
}); 