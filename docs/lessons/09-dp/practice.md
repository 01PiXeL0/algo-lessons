# Динамическое программирование: практика

В каждой задаче сначала запишите пять шагов: состояние, переход, база, порядок, ответ. Только потом пишите код.

<Task n="1" title="Лестница с ценой" level="easy">

На каждой ступеньке лестницы указана цена `cost[i]`. Можно начать с 0-й или 1-й ступеньки и шагать на 1 или 2 ступеньки. Наступив на ступеньку, платите её цену. Найдите минимальную стоимость, чтобы подняться выше последней ступеньки.

Пример: `[10, 15, 20]` → `15`; `[1, 100, 1, 1, 1, 100, 1, 1, 100, 1]` → `6`.

<template #hint>dp[i] — минимальная стоимость, чтобы оказаться на ступеньке i (до оплаты её цены). dp[i] = min(dp[i−1] + cost[i−1], dp[i−2] + cost[i−2]).</template>
<template #solution>

```python
def min_cost_climbing(cost):
    n = len(cost)
    dp = [0] * (n + 1)        # dp[0] = dp[1] = 0: стартуем бесплатно
    for i in range(2, n + 1):
        dp[i] = min(dp[i - 1] + cost[i - 1], dp[i - 2] + cost[i - 2])
    return dp[n]
```

**O(n)** времени; память можно сжать до **O(1)**.

</template>
</Task>

<Task n="2" title="Грабитель" level="easy">

Вдоль улицы стоят дома с деньгами `a[i]`. Нельзя грабить два соседних дома. Какую максимальную сумму можно собрать?

Пример: `[2, 7, 9, 3, 1]` → `12` (2 + 9 + 1).

<template #hint>dp[i] — максимум с первых i домов. Дом i либо пропускаем (dp[i−1]), либо грабим (dp[i−2] + a[i−1]).</template>
<template #solution>

```python
def rob(a):
    prev2, prev1 = 0, 0           # dp[i-2], dp[i-1]
    for x in a:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    return prev1
```

**O(n)** времени, **O(1)** памяти.

</template>
</Task>

<Task n="3" title="Число путей в сетке" level="medium">

Робот стоит в левом верхнем углу сетки `m × n` и может ходить только вправо или вниз. Некоторые клетки заняты препятствиями (`1`). Сколько существует путей в правый нижний угол?

```python
grid = [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
]   # ответ: 2
```

<template #hint>dp[i][j] = dp[i−1][j] + dp[i][j−1], если клетка свободна, и 0, если в ней препятствие.</template>
<template #solution>

```python
def unique_paths(grid):
    m, n = len(grid), len(grid[0])
    dp = [0] * n
    dp[0] = 1 if grid[0][0] == 0 else 0
    for i in range(m):
        for j in range(n):
            if grid[i][j] == 1:
                dp[j] = 0
            elif j > 0:
                dp[j] += dp[j - 1]    # dp[j] уже хранит значение сверху
    return dp[-1]
```

**O(m · n)** времени, **O(n)** памяти.

</template>
</Task>

<Task n="4" title="Размен: число способов" level="medium">

Сколькими способами можно набрать сумму `amount` монетами номиналов `coins` (каждой сколько угодно)? Способы, отличающиеся только порядком монет, считаются одинаковыми.

Пример: `coins = [1, 2, 5]`, `amount = 5` → `4` (5; 2+2+1; 2+1+1+1; 1+1+1+1+1).

<template #hint>Внешний цикл по монетам, внутренний по суммам: так каждая комбинация учитывается один раз, без перестановок.</template>
<template #solution>

```python
def count_change(coins, amount):
    dp = [1] + [0] * amount        # одна возможность набрать 0: ничего не брать
    for c in coins:
        for s in range(c, amount + 1):
            dp[s] += dp[s - c]
    return dp[amount]
```

**O(amount · len(coins))**. Если поменять циклы местами, получится число упорядоченных последовательностей (для примера 9 вместо 4).

</template>
</Task>

<Task n="5" title="Наибольшая возрастающая подпоследовательность" level="hard">

Найдите длину наибольшей строго возрастающей подпоследовательности списка.

Пример: `[10, 9, 2, 5, 3, 7, 101, 18]` → `4` (например, 2, 3, 7, 18).

Решите сначала за `O(n²)`, затем за `O(n log n)`.

<template #hint>O(n²): dp[i] — длина наибольшей подпоследовательности, заканчивающейся в i. O(n log n): храните tails[k] — минимальный возможный последний элемент подпоследовательности длины k + 1, и ищите место для нового элемента бинарным поиском.</template>
<template #solution>

```python
def lis_quadratic(a):
    if not a:
        return 0
    dp = [1] * len(a)
    for i in range(len(a)):
        for j in range(i):
            if a[j] < a[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp)

from bisect import bisect_left

def lis_fast(a):
    tails = []
    for x in a:
        i = bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)
```

Первое решение **O(n²)**, второе **O(n log n)**: массив `tails` всегда отсортирован.

</template>
</Task>

<Task n="6" title="Разбиение строки на слова" level="hard">

Дана строка без пробелов и словарь слов. Можно ли разбить строку на слова из словаря (слова можно повторять)?

Примеры: `('мамамылараму', {'мама', 'мыла', 'раму', 'мыл', 'ам'})` → `True`; `('котелок', {'кот', 'лок'})` → `False`.

<template #hint>dp[i] — можно ли разбить префикс s[:i]. dp[i] истинно, если есть j < i, где dp[j] истинно и s[j:i] в словаре.</template>
<template #solution>

```python
def word_break(s, words):
    max_len = max(map(len, words), default=0)
    dp = [True] + [False] * len(s)
    for i in range(1, len(s) + 1):
        for j in range(max(0, i - max_len), i):
            if dp[j] and s[j:i] in words:
                dp[i] = True
                break
    return dp[len(s)]
```

**O(n · L)** проверок, где `L` — длина самого длинного слова (каждая проверка ещё стоит **O(L)** на срез и хеширование).

</template>
</Task>
