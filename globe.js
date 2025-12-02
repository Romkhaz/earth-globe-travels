// Сцена, камера и рендерер
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.getElementById('container').appendChild(renderer.domElement);

// Фоновые звезды
function createStars() {
    const starsGeometry = new THREE.BufferGeometry();
    const starsMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.5 });
    
    const starsVertices = [];
    for (let i = 0; i < 10000; i++) {
        const x = (Math.random() - 0.5) * 2000;
        const y = (Math.random() - 0.5) * 2000;
        const z = (Math.random() - 0.5) * 2000;
        starsVertices.push(x, y, z);
    }
    
    starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3));
    const stars = new THREE.Points(starsGeometry, starsMaterial);
    scene.add(stars);
}

createStars();

// Создание Земли с текстурой
const earthGeometry = new THREE.SphereGeometry(5, 64, 64);
const earthTextureLoader = new THREE.TextureLoader();

// Используем бесплатную текстуру Земли
const earthTexture = earthTextureLoader.load(
    'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_atmos_2048.jpg',
    () => {
        console.log('Текстура Земли загружена');
    },
    undefined,
    (err) => {
        console.error('Ошибка загрузки текстуры:', err);
    }
);

const earthMaterial = new THREE.MeshPhongMaterial({
    map: earthTexture,
    shininess: 10
});

const earth = new THREE.Mesh(earthGeometry, earthMaterial);
scene.add(earth);

// Атмосфера
const atmosphereGeometry = new THREE.SphereGeometry(5.1, 64, 64);
const atmosphereMaterial = new THREE.MeshPhongMaterial({
    color: 0x63b3ff,
    transparent: true,
    opacity: 0.1,
    side: THREE.BackSide
});
const atmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
scene.add(atmosphere);

// Освещение от Солнца
const sunLight = new THREE.DirectionalLight(0xffffff, 1.5);
sunLight.position.set(10, 10, 5);
scene.add(sunLight);

// Дополнительное окружающее освещение
const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
scene.add(ambientLight);

// Визуализация Солнца
const sunGeometry = new THREE.SphereGeometry(0.5, 32, 32);
const sunMaterial = new THREE.MeshBasicMaterial({ 
    color: 0xffff00,
    emissive: 0xffff00,
    emissiveIntensity: 1
});
const sun = new THREE.Mesh(sunGeometry, sunMaterial);
sun.position.set(10, 10, 5);
scene.add(sun);

// Эффект свечения Солнца
const sunGlowGeometry = new THREE.SphereGeometry(0.7, 32, 32);
const sunGlowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffff00,
    transparent: true,
    opacity: 0.3
});
const sunGlow = new THREE.Mesh(sunGlowGeometry, sunGlowMaterial);
sunGlow.position.set(10, 10, 5);
scene.add(sunGlow);

// Камера
camera.position.z = 15;
camera.position.y = 5;
camera.lookAt(0, 0, 0);

// Управление камерой (вращение мышью)
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 8;
controls.maxDistance = 30;
controls.enablePan = false;

// Анимация вращения Солнца вокруг Земли
let sunAngle = 0;
const sunOrbitRadius = 15;

function animate() {
    requestAnimationFrame(animate);
    
    // Вращение Земли отключено - планета не вращается автоматически
    
    // Вращение Солнца вокруг Земли
    sunAngle += 0.002;
    sun.position.x = Math.cos(sunAngle) * sunOrbitRadius;
    sun.position.z = Math.sin(sunAngle) * sunOrbitRadius;
    sunGlow.position.x = sun.position.x;
    sunGlow.position.z = sun.position.z;
    
    // Обновление направления света от Солнца
    sunLight.position.copy(sun.position);
    
    // Пульсация свечения Солнца
    const glowScale = 1 + Math.sin(Date.now() * 0.003) * 0.1;
    sunGlow.scale.set(glowScale, glowScale, glowScale);
    
    controls.update();
    renderer.render(scene, camera);
}

animate();

// Обработка изменения размера окна
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// ========== ФУНКЦИОНАЛЬНОСТЬ ПУТЕШЕСТВИЙ ==========

const EARTH_RADIUS = 5;
let travels = [];
let routes = [];
let cityMarkers = [];
let animatedObjects = [];

// Цвета для разных видов транспорта
const transportColors = {
    plane: 0x2196F3,    // Синий
    train: 0xFF9800,    // Оранжевый
    car: 0x9C27B0       // Фиолетовый
};

// Преобразование широты/долготы в 3D координаты на сфере
function latLonToVector3(lat, lon, radius = EARTH_RADIUS) {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    
    const x = -(radius * Math.sin(phi) * Math.cos(theta));
    const z = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);
    
    return new THREE.Vector3(x, y, z);
}

// Геокодинг города через Nominatim API
async function geocodeCity(cityName) {
    try {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cityName)}&limit=1`,
            {
                headers: {
                    'User-Agent': 'TravelGlobeApp'
                }
            }
        );
        const data = await response.json();
        if (data && data.length > 0) {
            return {
                lat: parseFloat(data[0].lat),
                lon: parseFloat(data[0].lon),
                name: cityName
            };
        }
        return null;
    } catch (error) {
        console.error(`Ошибка геокодинга для ${cityName}:`, error);
        return null;
    }
}

// Создание маркера города
function createCityMarker(position, cityName) {
    const markerGeometry = new THREE.SphereGeometry(0.15, 16, 16);
    const markerMaterial = new THREE.MeshBasicMaterial({ 
        color: 0xff0000,
        emissive: 0xff0000,
        emissiveIntensity: 0.5
    });
    const marker = new THREE.Mesh(markerGeometry, markerMaterial);
    marker.position.copy(position);
    scene.add(marker);
    
    // Свечение вокруг маркера
    const glowGeometry = new THREE.SphereGeometry(0.2, 16, 16);
    const glowMaterial = new THREE.MeshBasicMaterial({
        color: 0xff0000,
        transparent: true,
        opacity: 0.3
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    glow.position.copy(position);
    scene.add(glow);
    
    cityMarkers.push({ marker, glow, name: cityName });
    return marker;
}

// Создание кривой между двумя точками на сфере (дуга для самолетов)
function createCurveBetweenPoints(start, end, transportType = 'plane', segments = 50) {
    const points = [];
    const startVector = start.clone().normalize();
    const endVector = end.clone().normalize();
    
    const heightOffset = transportType === 'plane' ? 0.4 : transportType === 'train' ? 0.05 : 0.02;
    
    // Для самолетов создаем дугу, для других - прямую линию
    if (transportType === 'plane') {
        // Создаем дугу через среднюю точку
        const midPoint = new THREE.Vector3().addVectors(startVector, endVector).normalize();
        const controlPoint = midPoint.clone().multiplyScalar(1.2);
        
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            // Квадратичная интерполяция для дуги
            const point = new THREE.Vector3()
                .addScaledVector(startVector, (1 - t) * (1 - t))
                .addScaledVector(controlPoint, 2 * (1 - t) * t)
                .addScaledVector(endVector, t * t);
            point.normalize();
            point.multiplyScalar(EARTH_RADIUS + heightOffset);
            points.push(point);
        }
    } else {
        // Прямая линия для поезда и машины
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const point = new THREE.Vector3().lerpVectors(startVector, endVector, t);
            point.normalize();
            point.multiplyScalar(EARTH_RADIUS + heightOffset);
            points.push(point);
        }
    }
    
    return points;
}

// Создание линии маршрута
function createRouteLine(start, end, transportType) {
    const color = transportColors[transportType] || 0xffffff;
    const points = createCurveBetweenPoints(start, end, transportType, 50);
    
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ 
        color: color,
        linewidth: 3,
        transparent: true,
        opacity: 0.7
    });
    
    const line = new THREE.Line(geometry, material);
    scene.add(line);
    
    return line;
}

// Анимация перемещения по маршруту
function animateTravel(start, end, transportType, duration = 3000, followCamera = false) {
    return new Promise((resolve) => {
        const color = transportColors[transportType] || 0xffffff;
        const startTime = Date.now();
        const points = createCurveBetweenPoints(start, end, transportType, 100);
        
        // Создаем объект для анимации (самолет/поезд/машина)
        let travelObject;
        if (transportType === 'plane') {
            const geometry = new THREE.ConeGeometry(0.12, 0.35, 8);
            const material = new THREE.MeshBasicMaterial({ color: color, emissive: color, emissiveIntensity: 0.8 });
            travelObject = new THREE.Mesh(geometry, material);
            // Крылья самолета
            const wingGeometry = new THREE.BoxGeometry(0.3, 0.02, 0.1);
            const wing = new THREE.Mesh(wingGeometry, material);
            wing.position.set(0, 0, 0);
            travelObject.add(wing);
        } else if (transportType === 'train') {
            const geometry = new THREE.BoxGeometry(0.18, 0.12, 0.25);
            const material = new THREE.MeshBasicMaterial({ color: color, emissive: color, emissiveIntensity: 0.6 });
            travelObject = new THREE.Mesh(geometry, material);
        } else {
            const geometry = new THREE.BoxGeometry(0.12, 0.1, 0.18);
            const material = new THREE.MeshBasicMaterial({ color: color, emissive: color, emissiveIntensity: 0.6 });
            travelObject = new THREE.Mesh(geometry, material);
        }
        
        scene.add(travelObject);
        animatedObjects.push(travelObject);
        
        function update() {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            if (progress < 1) {
                // Плавная интерполяция
                const exactIndex = progress * (points.length - 1);
                const pointIndex = Math.floor(exactIndex);
                const nextIndex = Math.min(pointIndex + 1, points.length - 1);
                const t = exactIndex - pointIndex;
                
                const point = points[pointIndex].clone().lerp(points[nextIndex], t);
                travelObject.position.copy(point);
                
                // Ориентация объекта по направлению движения
                if (nextIndex < points.length) {
                    const direction = new THREE.Vector3().subVectors(points[nextIndex], points[pointIndex]).normalize();
                    travelObject.lookAt(travelObject.position.clone().add(direction));
                }
                
                // Слежение камеры (опционально)
                if (followCamera && progress > 0.1 && progress < 0.9) {
                    const cameraOffset = point.clone().normalize().multiplyScalar(12);
                    camera.position.lerp(cameraOffset, 0.05);
                    camera.lookAt(point);
                }
                
                requestAnimationFrame(update);
            } else {
                scene.remove(travelObject);
                animatedObjects = animatedObjects.filter(obj => obj !== travelObject);
                resolve();
            }
        }
        
        update();
    });
}

// Добавление путешествия
async function addTravel(citiesString, transportType) {
    const cities = citiesString.split(',').map(c => c.trim()).filter(c => c);
    if (cities.length < 2) {
        alert('Введите минимум 2 города!');
        return;
    }
    
    // Геокодинг всех городов
    const cityCoords = [];
    for (const city of cities) {
        const coords = await geocodeCity(city);
        if (coords) {
            cityCoords.push(coords);
        } else {
            alert(`Не удалось найти координаты для города: ${city}`);
            return;
        }
    }
    
    // Создание маркеров и маршрутов
    const routeLines = [];
    const positions = cityCoords.map(coord => latLonToVector3(coord.lat, coord.lon));
    
    // Создаем маркеры для всех городов (только если их еще нет)
    positions.forEach((pos, index) => {
        const cityName = cityCoords[index].name;
        const existingMarker = cityMarkers.find(m => m.name === cityName);
        if (!existingMarker) {
            createCityMarker(pos, cityName);
        }
    });
    
    // Создаем линии маршрута
    for (let i = 0; i < positions.length - 1; i++) {
        const line = createRouteLine(positions[i], positions[i + 1], transportType);
        routeLines.push(line);
    }
    
    // Сохраняем путешествие
    const travel = {
        cities: cityCoords,
        positions: positions,
        transportType: transportType,
        lines: routeLines
    };
    
    travels.push(travel);
    routes.push(...routeLines);
    
    // Обновляем список путешествий
    updateTravelsList();
}

// Расчет расстояния между двумя точками на сфере (формула гаверсинуса)
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Радиус Земли в км
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// Обновление статистики
function updateStats() {
    const totalTravels = travels.length;
    const uniqueCities = new Set();
    let totalDistance = 0;
    
    travels.forEach(travel => {
        travel.cities.forEach(city => uniqueCities.add(city.name));
        for (let i = 0; i < travel.cities.length - 1; i++) {
            const city1 = travel.cities[i];
            const city2 = travel.cities[i + 1];
            totalDistance += calculateDistance(city1.lat, city1.lon, city2.lat, city2.lon);
        }
    });
    
    document.getElementById('total-travels').textContent = totalTravels;
    document.getElementById('total-cities').textContent = uniqueCities.size;
    document.getElementById('total-distance').textContent = Math.round(totalDistance);
}

// Обновление списка путешествий
function updateTravelsList() {
    const list = document.getElementById('travels-list');
    list.innerHTML = '';
    
    travels.forEach((travel, index) => {
        const item = document.createElement('div');
        item.className = `travel-item ${travel.transportType}`;
        const cityNames = travel.cities.map(c => c.name).join(' → ');
        const transportEmoji = travel.transportType === 'plane' ? '✈️' : 
                              travel.transportType === 'train' ? '🚂' : '🚗';
        
        // Расчет расстояния для этого путешествия
        let travelDistance = 0;
        for (let i = 0; i < travel.cities.length - 1; i++) {
            const city1 = travel.cities[i];
            const city2 = travel.cities[i + 1];
            travelDistance += calculateDistance(city1.lat, city1.lon, city2.lat, city2.lon);
        }
        
        item.innerHTML = `
            <div class="cities">${cityNames}</div>
            <div class="transport">${transportEmoji} ${travel.transportType === 'plane' ? 'Самолёт' : 
                travel.transportType === 'train' ? 'Поезд' : 'Машина'} • ${Math.round(travelDistance)} км</div>
            <button class="delete-btn" data-index="${index}">✕</button>
        `;
        list.appendChild(item);
    });
    
    // Обработчики удаления
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(e.target.getAttribute('data-index'));
            deleteTravel(index);
        });
    });
    
    updateStats();
    saveTravels();
}

// Анимация всех маршрутов
async function animateAllTravels() {
    if (travels.length === 0) {
        alert('Добавьте хотя бы одно путешествие!');
        return;
    }
    
    const animateBtn = document.getElementById('animate-btn');
    animateBtn.disabled = true;
    animateBtn.textContent = '⏸️ Анимация...';
    
    for (let travelIndex = 0; travelIndex < travels.length; travelIndex++) {
        const travel = travels[travelIndex];
        for (let i = 0; i < travel.positions.length - 1; i++) {
            await animateTravel(
                travel.positions[i], 
                travel.positions[i + 1], 
                travel.transportType,
                2500,
                travelIndex === 0 && i === 0 // Следить камерой только за первым сегментом
            );
            await new Promise(resolve => setTimeout(resolve, 300));
        }
    }
    
    animateBtn.disabled = false;
    animateBtn.textContent = '▶️ Анимировать все маршруты';
}

// Удаление одного путешествия
function deleteTravel(index) {
    if (index < 0 || index >= travels.length) return;
    
    const travel = travels[index];
    
    // Удаляем линии маршрута
    travel.lines.forEach(line => scene.remove(line));
    
    // Удаляем маркеры городов (если они не используются в других путешествиях)
    travel.cities.forEach(city => {
        const markerIndex = cityMarkers.findIndex(m => m.name === city.name);
        if (markerIndex !== -1) {
            const isUsedElsewhere = travels.some((t, i) => 
                i !== index && t.cities.some(c => c.name === city.name)
            );
            if (!isUsedElsewhere) {
                const { marker, glow } = cityMarkers[markerIndex];
                scene.remove(marker);
                scene.remove(glow);
                cityMarkers.splice(markerIndex, 1);
            }
        }
    });
    
    // Удаляем из массивов
    travels.splice(index, 1);
    routes = routes.filter(line => !travel.lines.includes(line));
    
    updateTravelsList();
}

// Очистка всех маршрутов
function clearAll() {
    if (!confirm('Удалить все путешествия?')) return;
    
    travels.forEach(travel => {
        travel.lines.forEach(line => scene.remove(line));
    });
    cityMarkers.forEach(({ marker, glow }) => {
        scene.remove(marker);
        scene.remove(glow);
    });
    animatedObjects.forEach(obj => scene.remove(obj));
    
    travels = [];
    routes = [];
    cityMarkers = [];
    animatedObjects = [];
    
    updateTravelsList();
    localStorage.removeItem('travelsData');
}

// Сохранение путешествий в localStorage
function saveTravels() {
    const dataToSave = travels.map(travel => ({
        cities: travel.cities,
        transportType: travel.transportType
    }));
    localStorage.setItem('travelsData', JSON.stringify(dataToSave));
}

// Загрузка путешествий из localStorage
async function loadTravels() {
    const saved = localStorage.getItem('travelsData');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            for (const travelData of data) {
                const citiesString = travelData.cities.map(c => c.name).join(', ');
                await addTravel(citiesString, travelData.transportType);
            }
        } catch (error) {
            console.error('Ошибка загрузки данных:', error);
        }
    }
}

// Экспорт данных
function exportTravels() {
    const dataToExport = {
        version: '1.0',
        year: new Date().getFullYear(),
        travels: travels.map(travel => ({
            cities: travel.cities.map(c => c.name),
            transportType: travel.transportType,
            distance: (() => {
                let dist = 0;
                for (let i = 0; i < travel.cities.length - 1; i++) {
                    const c1 = travel.cities[i];
                    const c2 = travel.cities[i + 1];
                    dist += calculateDistance(c1.lat, c1.lon, c2.lat, c2.lon);
                }
                return Math.round(dist);
            })()
        })),
        stats: {
            totalTravels: travels.length,
            totalCities: new Set(travels.flatMap(t => t.cities.map(c => c.name))).size,
            totalDistance: (() => {
                let total = 0;
                travels.forEach(travel => {
                    for (let i = 0; i < travel.cities.length - 1; i++) {
                        const c1 = travel.cities[i];
                        const c2 = travel.cities[i + 1];
                        total += calculateDistance(c1.lat, c1.lon, c2.lat, c2.lon);
                    }
                });
                return Math.round(total);
            })()
        }
    };
    
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-travels-${new Date().getFullYear()}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

// Импорт данных
async function importTravels(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (data.travels && Array.isArray(data.travels)) {
                // Очищаем текущие данные без подтверждения
                travels.forEach(travel => {
                    travel.lines.forEach(line => scene.remove(line));
                });
                cityMarkers.forEach(({ marker, glow }) => {
                    scene.remove(marker);
                    scene.remove(glow);
                });
                animatedObjects.forEach(obj => scene.remove(obj));
                
                travels = [];
                routes = [];
                cityMarkers = [];
                animatedObjects = [];
                localStorage.removeItem('travelsData');
                
                // Загружаем новые
                for (const travelData of data.travels) {
                    if (travelData.cities && travelData.cities.length >= 2) {
                        const citiesString = travelData.cities.join(', ');
                        await addTravel(citiesString, travelData.transportType || 'plane');
                    }
                }
                alert(`Импортировано ${data.travels.length} путешествий!`);
            } else {
                alert('Неверный формат файла!');
            }
        } catch (error) {
            console.error('Ошибка импорта:', error);
            alert('Ошибка при импорте файла!');
        }
    };
    reader.readAsText(file);
    event.target.value = ''; // Сброс input
}

// Обработчики событий
document.getElementById('add-travel-btn').addEventListener('click', async () => {
    const citiesInput = document.getElementById('cities-input').value;
    const transportType = document.getElementById('transport-type').value;
    
    if (!citiesInput.trim()) {
        alert('Введите города!');
        return;
    }
    
    const btn = document.getElementById('add-travel-btn');
    btn.disabled = true;
    btn.textContent = '⏳ Загрузка...';
    
    await addTravel(citiesInput, transportType);
    document.getElementById('cities-input').value = '';
    
    btn.disabled = false;
    btn.textContent = '➕ Добавить маршрут';
});

document.getElementById('animate-btn').addEventListener('click', animateAllTravels);
document.getElementById('clear-btn').addEventListener('click', clearAll);
document.getElementById('export-btn').addEventListener('click', exportTravels);
document.getElementById('import-btn').addEventListener('click', () => {
    document.getElementById('import-file').click();
});
document.getElementById('import-file').addEventListener('change', importTravels);

// Enter для добавления
document.getElementById('cities-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        document.getElementById('add-travel-btn').click();
    }
});

// Загрузка сохраненных путешествий при старте
window.addEventListener('load', () => {
    loadTravels();
});

