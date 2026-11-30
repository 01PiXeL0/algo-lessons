# Поиск: практика

<Task n="1" title="Бинарный поиск" level="easy">

Реализуйте бинарный поиск: верните индекс `target` в отсортированном списке или `-1`. `bisect` не использовать.

Пример: `([-1, 0, 3, 5, 9, 12], 9)` → `4`; `([-1, 0, 3, 5, 9, 12], 2)` → `-1`.

<template #hint>Держите границы lo и hi. Сравнивайте с a[mid] и отбрасывайте половину.</template>
<template #solution>

```python
def search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
```

**O(log n)** времени, **O(1)** памяти.

</template>
</Task>

<Task n="2" title="Целый квадратный корень" level="easy">

Для неотрицательного целого `x` верните `⌊√x⌋`, не используя `**`, `math.sqrt` и `math.isqrt`.

Пример: `8` → `2`; `16` → `4`; `0` → `0`.

<template #hint>Найдите наибольшее r, для которого r · r ≤ x. Условие r · r > x монотонно.</template>
<template #solution>

```python
def isqrt(x):
    lo, hi = 0, x + 1            # ответ в [0, x]; ищем первое r с r*r > x
    while lo < hi:
        mid = (lo + hi) // 2
        if mid * mid > x:
            hi = mid
        else:
            lo = mid + 1
    return lo - 1
```

**O(log x)**.

</template>
</Task>

<Task n="3" title="Первое и последнее вхождение" level="medium">

Дан отсортированный список и число. Верните пару индексов первого и последнего вхождения или `(-1, -1)`. Решение за `O(log n)`.

Пример: `([5, 7, 7, 8, 8, 10], 8)` → `(3, 4)`; `([5, 7, 7, 8, 8, 10], 6)` → `(-1, -1)`.

<template #hint>Два бинарных поиска: lower_bound и upper_bound − 1.</template>
<template #solution>

```python
from bisect import bisect_left, bisect_right

def search_range(a, x):
    left = bisect_left(a, x)
    if left == len(a) or a[left] != x:
        return (-1, -1)
    return (left, bisect_right(a, x) - 1)
```

**O(log n)**. Решение «нашли одно вхождение и расходимся в стороны» в худшем случае **O(n)**.

</template>
</Task>

<Task n="4" title="Поиск в повёрнутом массиве" level="medium">

Отсортированный массив различных чисел циклически сдвинули: `[0, 1, 2, 4, 5, 6, 7]` → `[4, 5, 6, 7, 0, 1, 2]`. Найдите индекс `target` за `O(log n)` или верните `-1`.

Пример: `([4, 5, 6, 7, 0, 1, 2], 0)` → `4`.

<template #hint>Хотя бы одна из половин [lo, mid] или [mid, hi] всегда отсортирована. Проверьте, лежит ли target в ней.</template>
<template #solution>

```python
def search_rotated(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[lo] <= a[mid]:                       # левая половина отсортирована
            if a[lo] <= target < a[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                                     # правая половина отсортирована
            if a[mid] < target <= a[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1
```

**O(log n)**.

</template>
</Task>

<Task n="5" title="Скорость поедания бананов" level="hard">

Есть кучки бананов `piles`. За час можно съесть до `k` бананов из одной кучки (если в кучке меньше, оставшееся время часа пропадает). Найдите минимальное целое `k`, чтобы съесть всё за `h` часов (`h ≥ len(piles)`).

Пример: `piles = [3, 6, 7, 11]`, `h = 8` → `4`.

<template #hint>Бинарный поиск по ответу на отрезке [1, max(piles)]. Время при скорости k равно сумме ⌈p / k⌉.</template>
<template #solution>

```python
def min_eating_speed(piles, h):
    def hours(k):
        return sum((p + k - 1) // k for p in piles)   # сумма ⌈p / k⌉

    lo, hi = 1, max(piles)
    while lo < hi:
        mid = (lo + hi) // 2
        if hours(mid) <= h:
            hi = mid
        else:
            lo = mid + 1
    return lo
```

Проверка **O(n)**, шагов **O(log max)**: всего **O(n log max(piles))**.

</template>
</Task>

<Task n="6" title="Поиск подстроки" level="hard">

Реализуйте функцию `find_all(text, pattern)`, которая возвращает список всех позиций вхождения `pattern` в `text` (вхождения могут перекрываться) за `O(n + m)` в среднем. Встроенные `find`, `index` и `re` не использовать.

Пример: `('абабаб', 'аба')` → `[0, 2]`.

<template #hint>Алгоритм Рабина — Карпа: скользящий хеш окна длины m, при совпадении хешей сравните строки.</template>
<template #solution>

```python
def find_all(text, pattern, base=911, mod=(1 << 61) - 1):
    n, m = len(text), len(pattern)
    if m == 0 or m > n:
        return []
    high = pow(base, m - 1, mod)
    hp = ht = 0
    for i in range(m):
        hp = (hp * base + ord(pattern[i])) % mod
        ht = (ht * base + ord(text[i])) % mod
    res = []
    for i in range(n - m + 1):
        if hp == ht and text[i:i + m] == pattern:
            res.append(i)
        if i + m < n:
            ht = ((ht - ord(text[i]) * high) * base + ord(text[i + m])) % mod
    return res
```

В среднем **O(n + m)**: строки сравниваются почти только при настоящих совпадениях.

</template>
</Task>
