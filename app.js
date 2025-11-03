// Global state
let generatedKeys = null;

// Tab switching
document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
        const tabName = tab.dataset.tab;

        // Update active states
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

        tab.classList.add('active');
        document.getElementById(tabName).classList.add('active');
    });
});


// Helper functions
function gcd(a, b) {
    while (b !== 0) {
        let temp = b;
        b = a % b;
        a = temp;
    }
    return a;
}

function extendedGCD(a, b) {
    if (b === 0) {
        return {gcd: a, x: 1, y: 0};
    }
    const result = extendedGCD(b, a % b);
    return {
        gcd: result.gcd,
        x: result.y,
        y: result.x - Math.floor(a / b) * result.y
    };
}

function modInverse(t, m) {
    const result = extendedGCD(t, m);
    if (result.gcd !== 1) {
        return null;
    }
    return (result.x % m + m) % m;
}

function isSuperincreasing(sequence) {
    let sum = 0;
    for (let i = 0; i < sequence.length; i++) {
        if (sequence[i] <= sum && i > 0) {
            return false;
        }
        sum += sequence[i];
    }
    return true;
}

function solveKnapsack(target, sequence) {
    const result = [];
    let remaining = target;

    for (let i = sequence.length - 1; i >= 0; i--) {
        if (remaining >= sequence[i]) {
            result.unshift(1);
            remaining -= sequence[i];
        } else {
            result.unshift(0);
        }
    }

    return result;
}

function textToBinary(text) {
    let binary = '';
    for (let i = 0; i < text.length; i++) {
        const charCode = text.charCodeAt(i);
        binary += charCode.toString(2).padStart(8, '0');
    }
    return binary;
}

function binaryToText(binary) {
    let text = '';
    for (let i = 0; i < binary.length; i += 8) {
        const byte = binary.substr(i, 8);
        text += String.fromCharCode(parseInt(byte, 2));
    }
    return text;
}

function parseNumberArray(str) {
    return str.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
}

// Load example
function loadExample() {
    document.getElementById('sequenceInput').value = '1, 3, 6, 13, 27, 52';
    document.getElementById('mInput').value = '150';
    document.getElementById('tInput').value = '7';
}

// Generate keys
function generateKeys() {
    const resultDiv = document.getElementById('keygenResult');
    resultDiv.innerHTML = '';

    try {
        // Parse inputs
        const B = parseNumberArray(document.getElementById('sequenceInput').value);
        const m = parseInt(document.getElementById('mInput').value);
        const t = parseInt(document.getElementById('tInput').value);

        // Validate
        if (B.length === 0) {
            throw new Error('Послідовність B порожня або неправильна');
        }

        if (!isSuperincreasing(B)) {
            throw new Error('Послідовність не є суперзростаючою');
        }

        const sumB = B.reduce((a, b) => a + b, 0);
        if (m <= sumB) {
            throw new Error(`m має бути більшим за суму елементів B (${sumB})`);
        }

        if (gcd(t, m) !== 1) {
            throw new Error('t має бути взаємно простим з m');
        }

        // Generate public key A
        const A = B.map(bi => (bi * t) % m);

        // Store generated keys
        generatedKeys = {B, m, t, A};

        // Update encryption and decryption inputs
        document.getElementById('publicKeyInput').value = A.join(', ');
        document.getElementById('privateKeyInput').value = B.join(', ');
        document.getElementById('mDecryptInput').value = m;
        document.getElementById('tDecryptInput').value = t;

        // Display results
        resultDiv.innerHTML = `
                    <div class="success-message">
                        Ключі успішно згенеровано!
                    </div>
                    <div class="result-box">
                        <h4>Закритий ключ</h4>
                        <div class="result-item"><strong>B:</strong> [${B.join(', ')}]</div>
                        <div class="result-item"><strong>m:</strong> ${m}</div>
                        <div class="result-item"><strong>t:</strong> ${t}</div>
                    </div>
                    <div class="result-box">
                        <h4>Публічний ключ</h4>
                        <div class="result-item"><strong>A:</strong> [${A.join(', ')}]</div>
                    </div>
                    <div class="steps">
                        <h4>Кроки обчислення</h4>
                        <div class="step">Сума елементів B: ${sumB}</div>
                        <div class="step">m = ${m} > ${sumB} ✓</div>
                        <div class="step">gcd(${t}, ${m}) = ${gcd(t, m)} ✓</div>
                        <div class="step">Публічний ключ обчислено: aᵢ = (bᵢ × t) mod m</div>
                        ${A.map((ai, i) => `<div class="step">a${i + 1} = (${B[i]} × ${t}) mod ${m} = ${ai}</div>`).join('')}
                    </div>
                `;
    } catch (error) {
        resultDiv.innerHTML = `<div class="error-message">${error.message}</div>`;
    }
}

// Encrypt message
function encryptMessage() {
    const resultDiv = document.getElementById('encryptResult');
    resultDiv.innerHTML = '';

    try {
        const message = document.getElementById('messageInput').value;
        const A = parseNumberArray(document.getElementById('publicKeyInput').value);

        if (!message) {
            throw new Error('Введіть повідомлення для шифрування');
        }

        if (A.length === 0) {
            throw new Error('Публічний ключ порожній або неправильний');
        }

        const n = A.length;
        const binary = textToBinary(message);

        // Pad binary to multiple of n
        const paddedLength = Math.ceil(binary.length / n) * n;
        const paddedBinary = binary.padEnd(paddedLength, '0');

        // Split into blocks
        const blocks = [];
        for (let i = 0; i < paddedBinary.length; i += n) {
            blocks.push(paddedBinary.substr(i, n));
        }

        // Encrypt each block
        const ciphertext = [];
        const steps = [];

        for (let i = 0; i < blocks.length; i++) {
            const block = blocks[i];
            let C = 0;
            const calculations = [];

            for (let j = 0; j < n; j++) {
                const bit = parseInt(block[j]);
                if (bit === 1) {
                    C += A[j];
                    calculations.push(`${A[j]}`);
                }
            }

            ciphertext.push(C);
            steps.push(`Блок ${i + 1}: ${block} → ${calculations.join(' + ')} = ${C}`);
        }

        // Display results
        resultDiv.innerHTML = `
                    <div class="success-message">
                        Повідомлення успішно зашифровано!
                    </div>
                    <div class="result-box">
                        <h4>Результат шифрування</h4>
                        <div class="result-item"><strong>Оригінальне повідомлення:</strong> ${message}</div>
                        <div class="result-item"><strong>Бінарне представлення:</strong> ${binary}</div>
                        <div class="result-item"><strong>Шифротекст:</strong> [${ciphertext.join(', ')}]</div>
                    </div>
                    <div class="steps">
                        <h4>Кроки шифрування</h4>
                        <div class="step">Довжина блоку: ${n} біт</div>
                        <div class="step">Кількість блоків: ${blocks.length}</div>
                        ${steps.map(s => `<div class="step">${s}</div>`).join('')}
                    </div>
                `;

        // Update decryption input
        document.getElementById('ciphertextInput').value = ciphertext.join(', ');
    } catch (error) {
        resultDiv.innerHTML = `<div class="error-message">${error.message}</div>`;
    }
}

// Decrypt message
function decryptMessage() {
    const resultDiv = document.getElementById('decryptResult');
    resultDiv.innerHTML = '';

    try {
        const ciphertext = parseNumberArray(document.getElementById('ciphertextInput').value);
        const B = parseNumberArray(document.getElementById('privateKeyInput').value);
        const m = parseInt(document.getElementById('mDecryptInput').value);
        const t = parseInt(document.getElementById('tDecryptInput').value);

        if (ciphertext.length === 0) {
            throw new Error('Шифротекст порожній або неправильний');
        }

        if (B.length === 0) {
            throw new Error('Закритий ключ порожній або неправильний');
        }

        if (!isSuperincreasing(B)) {
            throw new Error('Закритий ключ не є суперзростаючою послідовністю');
        }

        // Calculate modular inverse
        const tInv = modInverse(t, m);
        if (tInv === null) {
            throw new Error('Неможливо обчислити модульне обернення для t');
        }

        const n = B.length;
        let binary = '';
        const steps = [];

        // Decrypt each block
        for (let i = 0; i < ciphertext.length; i++) {
            const C = ciphertext[i];
            const CPrime = (C * tInv) % m;
            const bits = solveKnapsack(CPrime, B);

            binary += bits.join('');
            steps.push(`Блок ${i + 1}: C = ${C}, C' = (${C} × ${tInv}) mod ${m} = ${CPrime} → ${bits.join('')}`);
        }

        // Convert binary to text
        const decryptedMessage = binaryToText(binary).replace(/\0/g, '');

        // Display results
        resultDiv.innerHTML = `
                    <div class="success-message">
                        Повідомлення успішно розшифровано!
                    </div>
                    <div class="result-box">
                        <h4>Результат розшифрування</h4>
                        <div class="result-item"><strong>Шифротекст:</strong> [${ciphertext.join(', ')}]</div>
                        <div class="result-item"><strong>Бінарне представлення:</strong> ${binary}</div>
                        <div class="result-item"><strong>Розшифроване повідомлення:</strong> ${decryptedMessage}</div>
                    </div>
                    <div class="steps">
                        <h4>Кроки розшифрування</h4>
                        <div class="step">t⁻¹ mod m = ${tInv} (модульне обернення ${t} за модулем ${m})</div>
                        ${steps.map(s => `<div class="step">${s}</div>`).join('')}
                    </div>
                `;
    } catch (error) {
        resultDiv.innerHTML = `<div class="error-message">${error.message}</div>`;
    }
}

// Initialize with example on load
window.addEventListener('load', () => {
    loadExample();
});
