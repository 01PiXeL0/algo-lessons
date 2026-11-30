# Сортировки: практика

<Task n="1" title="Сортировка вставками по убыванию" level="easy">

Измените сортировку вставками так, чтобы она сортировала список по убыванию. Встроенные `sort` и `sorted` не используйте.

Пример: `[3, 1, 4, 1, 5]` → `[5, 4, 3, 1, 1]`.

<template #hint>Достаточно поменять одно сравнение.</template>
<template #solution>

```python
def insertion_sort_desc(a):
    for i in range(1, len(a)):
        x = a[i]
        j = i - 1
        while j >= 0 and a[j] < x:   # было a[j] > x
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = x
    return a
```

**O(n²)** в худшем случае, **O(1)** памяти.

</template>
</Task>

<Task n="2" title="Сортировка по нескольким ключам" level="easy">

Дан список студентов `(имя, балл)`. Отсортируйте по баллу по убыванию, а при равных баллах — по имени по алфавиту.

Пример: `[('Вера', 90), ('Анна', 95), ('Борис', 90)]` → `[('Анна', 95), ('Борис', 90), ('Вера', 90)]`.

<template #hint>Ключ сортировки может быть кортежем. Для числа по убыванию возьмите его со знаком минус.</template>
<template #solution>

```python
def rank(students):
    return sorted(students, key=lambda s: (-s[1], s[0]))
```

**O(n log n)**.

</template>
</Task>

<Task n="3" title="Слияние отсортированных массивов" level="medium">

Даны два отсортированных списка. Слейте их в один отсортированный за `O(n + m)`, не используя `sorted`.

Пример: `[1, 4, 7]` и `[2, 3, 9, 10]` → `[1, 2, 3, 4, 7, 9, 10]`.

<template #hint>Два указателя: на каждом шаге берите меньший из текущих элементов.</template>
<template #solution>

```python
def merge(a, b):
    i = j = 0
    out = []
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i]); i += 1
        else:
            out.append(b[j]); j += 1
    out.extend(a[i:])
    out.extend(b[j:])
    return out
```

**O(n + m)** времени и памяти.

</template>
</Task>

<Task n="4" title="Сортировка трёх цветов" level="medium">

Список содержит только числа 0, 1 и 2. Отсортируйте его **за один проход** и **на месте** (задача о голландском флаге Дейкстры).

Пример: `[2, 0, 2, 1, 1, 0]` → `[0, 0, 1, 1, 2, 2]`.

<template #hint>Три указателя: low — граница нулей, mid — текущий элемент, high — граница двоек.</template>
<template #solution>

```python
def sort_colors(a):
    low, mid, high = 0, 0, len(a) - 1
    while mid <= high:
        if a[mid] == 0:
            a[low], a[mid] = a[mid], a[low]
            low += 1
            mid += 1
        elif a[mid] == 1:
            mid += 1
        else:
            a[mid], a[high] = a[high], a[mid]
            high -= 1          # mid не двигаем: пришедший элемент ещё не проверен
    return a
```

**O(n)** времени, **O(1)** памяти. Сортировка подсчётом тоже даёт **O(n)**, но за два прохода.

</template>
</Task>

<Task n="5" title="k-й наименьший элемент" level="hard">

Найдите `k`-й наименьший элемент неотсортированного списка (k от 1) **в среднем за `O(n)`**, без полной сортировки.

Пример: `[7, 10, 4, 3, 20, 15]`, `k = 3` → `7`.

<template #hint>Алгоритм быстрого выбора (quickselect): разбиение как в быстрой сортировке, но рекурсия только в ту часть, где лежит k-й элемент.</template>
<template #solution>

```python
import random

def quickselect(a, k):
    a = list(a)
    lo, hi, target = 0, len(a) - 1, k - 1
    while True:
        r = random.randint(lo, hi)
        a[r], a[hi] = a[hi], a[r]
        pivot, i = a[hi], lo
        for j in range(lo, hi):
            if a[j] < pivot:
                a[i], a[j] = a[j], a[i]
                i += 1
        a[i], a[hi] = a[hi], a[i]
        if i == target:
            return a[i]
        if i < target:
            lo = i + 1
        else:
            hi = i - 1
```

В среднем размер части уменьшается вдвое: `n + n/2 + n/4 + … = 2n`, то есть **O(n)**. В худшем случае **O(n²)**.

</template>
</Task>

<Task n="6" title="Подсчёт инверсий" level="hard">

**Инверсия** — пара индексов `i < j`, для которой `a[i] > a[j]`. Посчитайте число инверсий за `O(n log n)`. Это мера «неотсортированности» массива.

Пример: `[2, 4, 1, 3, 5]` → `3` (пары 2>1, 4>1, 4>3).

<template #hint>Модифицируйте сортировку слиянием: когда при слиянии берёте элемент из правой половины, он образует инверсии со всеми оставшимися элементами левой.</template>
<template #solution>

```python
def count_inversions(a):
    def sort(arr):
        if len(arr) <= 1:
            return arr, 0
        mid = len(arr) // 2
        left, x = sort(arr[:mid])
        right, y = sort(arr[mid:])
        merged, inv = [], x + y
        i = j = 0
        while i < len(left) and j < len(right):
            if left[i] <= right[j]:
                merged.append(left[i]); i += 1
            else:
                merged.append(right[j]); j += 1
                inv += len(left) - i       # все оставшиеся в left больше right[j]
        merged += left[i:] + right[j:]
        return merged, inv
    return sort(list(a))[1]
```

**O(n log n)**. Перебор всех пар дал бы **O(n²)**.

</template>
</Task>
