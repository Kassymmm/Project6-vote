# Project6-vote

Готовый шаблон лабораторной работы **«Разработка децентрализованной системы голосования на основе смарт-контрактов»**.

## Что внутри

- `hardhat/` — контракт `Ballot.sol`, конфигурация Hardhat и скрипт деплоя в BNB Smart Chain Testnet.
- `frontend/` — статический front-end на HTML/CSS/JavaScript + ethers.js.

## 1. Подготовка кошелька

1. Установите MetaMask.
2. Добавьте сеть **BSC Testnet**.
3. Получите тестовые tBNB в faucet.

## 2. Деплой контракта

Откройте терминал:

```bash
cd hardhat
npm install
cp .env.example .env
```

Отредактируйте `.env`:

```env
RPC_URL=https://bsc-testnet-dataseed.bnbchain.org
PRIVATE_KEY=ВАШ_ПРИВАТНЫЙ_КЛЮЧ_БЕЗ_0x
PROPOSALS=Candidate1,Candidate2,Candidate3
```

Скомпилируйте и задеплойте:

```bash
npm run compile
npm run deploy:testnet
```

После деплоя в консоли появится адрес контракта.

## 3. Настройка front-end

Откройте файл `frontend/config.js` и вставьте адрес контракта, а также те же названия кандидатов, которые вы использовали в `.env`:

```js
window.APP_CONFIG = {
  contractAddress: "0xВАШ_АДРЕС_КОНТРАКТА",
  proposals: ["Candidate1", "Candidate2", "Candidate3"],
  chain: {
    chainIdHex: "0x61",
    chainIdDec: 97,
    chainName: "BSC Testnet",
    rpcUrls: ["https://bsc-testnet-dataseed.bnbchain.org"],
    blockExplorerUrls: ["https://testnet.bscscan.com"],
    nativeCurrency: {
      name: "tBNB",
      symbol: "tBNB",
      decimals: 18,
    },
  },
};
```

## 4. Локальный запуск front-end

Можно открыть `frontend/index.html` напрямую в браузере, но удобнее запустить локальный сервер.

Пример через VS Code Live Server или Python:

```bash
cd frontend
python -m http.server 8080
```

Затем откройте:

```text
http://localhost:8080
```

## 5. Публикация front-end

Самый простой вариант:

- GitHub Pages
- Netlify
- Vercel

Для публикации достаточно загрузить содержимое папки `frontend/` как статический сайт.

## 6. Сценарий демонстрации лабораторной

1. Председатель деплоит контракт.
2. Председатель выдаёт право голоса двум или более участникам.
3. Один участник голосует напрямую.
4. Второй участник делегирует голос другому адресу.
5. На front-end показываются текущие результаты.
6. После завершения видно победившее предложение.

## 7. Что показать преподавателю

- исходный код `Ballot.sol`
- адрес контракта в BNB Testnet
- ссылку на опубликованный front-end
- работу функций:
  - `giveRightToVote`
  - `delegate`
  - `vote`
  - отображение победителя

## 8. Важные замечания

- Не публикуйте приватный ключ.
- Названия кандидатов должны быть короткими, потому что в контракте используется `bytes32`.
- Председатель — это адрес, с которого был развёрнут контракт.
