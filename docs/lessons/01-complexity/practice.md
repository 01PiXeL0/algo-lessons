# Сложность и O-нотация: практика

Сначала попробуйте решить задачу сами. Подсказку открывайте после 10–15 минут размышлений. Своё решение можно отправить на проверку ИИ под каждой задачей.

<Task n="1" title="Вложенные циклы" level="easy">

Какова временная сложность фрагмента?

```python
for i in range(n):
    for j in range(n):
        print(i, j)
```

<template #hint>Посчитайте, сколько раз выполнится тело внутреннего цикла.</template>
<template #solution>

Внешний цикл выполняется `n` раз, внутренний — `n` раз на каждой итерации внешнего. Всего `n · n = n²` выполнений, то есть **O(n²)**.

</template>
</Task>

<Task n="2" title="Удвоение счётчика" level="easy">

Какова сложность фрагмента?

```python
i = 1
while i < n:
    i *= 2
```

<template #hint>Каким будет `i` после k итераций?</template>
<template #solution>

После `k` итераций `i = 2ᵏ`. Цикл заканчивается, когда `2ᵏ ≥ n`, то есть при `k ≈ log₂ n`. Сложность **O(log n)**.

</template>
</Task>

<Task n="3" title="Треугольный цикл" level="medium">

Какова сложность фрагмента? Сколько ровно раз выполнится `count += 1`?

```python
count = 0
for i in range(n):
    for j in range(i):
        count += 1
```

<template #hint>При i = 0 внутренний цикл выполнится 0 раз, при i = 1 — 1 раз… Сложите арифметическую прогрессию.</template>
<template #solution>

`0 + 1 + 2 + … + (n−1) = n(n−1)/2`. Это примерно `n²/2`, после отбрасывания константы **O(n²)**.

</template>
</Task>

<Task n="4" title="Скрытая сложность" level="medium">

Функция ищет числа, которые есть в обоих списках. Оцените её сложность, если `len(a) = n`, `len(b) = m`. Перепишите функцию, чтобы она работала за `O(n + m)`.

```python
def common(a, b):
    result = []
    for x in a:
        if x in b and x not in result:
            result.append(x)
    return result
```

<template #hint>Сколько стоит проверка `x in b`, если `b` — список? А `x not in result`?</template>
<template #solution>

`x in b` для списка стоит `O(m)`, `x not in result` — до `O(n)`. Итого **O(n · (n + m))**.

Если превратить `b` и результат во множества, проверки станут `O(1)` в среднем:

```python
def common(a, b):
    b_set = set(b)            # O(m)
    seen = set()
    result = []
    for x in a:               # O(n)
        if x in b_set and x not in seen:
            seen.add(x)
            result.append(x)
    return result             # O(n + m)
```

</template>
</Task>

<Task n="5" title="Сумма пар" level="hard">

Дан список `a` из `n` целых чисел и число `target`. Нужно узнать, есть ли два элемента с разными индексами, сумма которых равна `target`.

1. Напишите решение за `O(n²)`.
2. Напишите решение за `O(n log n)` без дополнительной памяти, кроме сортировки.
3. Напишите решение за `O(n)` в среднем.

Пример: `a = [3, 8, 1, 5]`, `target = 9` → `True` (8 + 1).

<template #hint>Для O(n log n) отсортируйте массив и двигайте два указателя с концов навстречу. Для O(n) запоминайте просмотренные числа во множестве и ищите target − x.</template>
<template #solution>

```python
def two_sum_slow(a, target):          # O(n²)
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] + a[j] == target:
                return True
    return False

def two_sum_sorted(a, target):        # O(n log n)
    a = sorted(a)
    i, j = 0, len(a) - 1
    while i < j:
        s = a[i] + a[j]
        if s == target:
            return True
        if s < target:
            i += 1
        else:
            j -= 1
    return False

def two_sum_hash(a, target):          # O(n) в среднем, O(n) памяти
    seen = set()
    for x in a:
        if target - x in seen:
            return True
        seen.add(x)
    return False
```

</template>
</Task>
