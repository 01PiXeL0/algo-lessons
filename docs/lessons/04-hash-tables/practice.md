# Хеш-таблицы: практика

<Task n="1" title="Первый неповторяющийся символ" level="easy">

Найдите индекс первого символа строки, который встречается в ней ровно один раз. Если такого нет, верните `-1`.

Примеры: `'алгоритмы'` → `0`; `'аабб'` → `-1`; `'абба'` → `-1`; `'кокос'` → `4`.

<template #hint>Сначала посчитайте частоты всех символов, затем пройдите строку ещё раз.</template>
<template #solution>

```python
from collections import Counter

def first_unique(s):
    freq = Counter(s)
    for i, ch in enumerate(s):
        if freq[ch] == 1:
            return i
    return -1
```

Два прохода: **O(n)** времени, **O(k)** памяти, где `k` — размер алфавита.

</template>
</Task>

<Task n="2" title="Анаграммы" level="easy">

Проверьте, являются ли две строки анаграммами (состоят из одних и тех же букв в одинаковом количестве).

Примеры: `('листок', 'столик')` → `True`; `('кот', 'кит')` → `False`.

<template #hint>Сравните словари частот.</template>
<template #solution>

```python
from collections import Counter

def is_anagram(a, b):
    return len(a) == len(b) and Counter(a) == Counter(b)
```

**O(n)** времени. Вариант `sorted(a) == sorted(b)` тоже верен, но работает за **O(n log n)**.

</template>
</Task>

<Task n="3" title="Группировка анаграмм" level="medium">

Дан список слов. Сгруппируйте анаграммы вместе.

Пример: `['кот', 'ток', 'дом', 'кто', 'мод']` → `[['кот', 'ток', 'кто'], ['дом', 'мод']]` (порядок групп не важен).

<template #hint>У всех анаграмм одинаковая отсортированная запись. Используйте её как ключ словаря.</template>
<template #solution>

```python
from collections import defaultdict

def group_anagrams(words):
    groups = defaultdict(list)
    for w in words:
        groups[''.join(sorted(w))].append(w)
    return list(groups.values())
```

**O(n · L log L)**, где `n` — число слов, `L` — максимальная длина слова.

</template>
</Task>

<Task n="4" title="Самая длинная последовательность" level="medium">

Дан неотсортированный список целых чисел. Найдите длину самой длинной последовательности подряд идущих чисел (не обязательно стоящих рядом в списке). Решение за `O(n)`.

Пример: `[100, 4, 200, 1, 3, 2]` → `4` (числа 1, 2, 3, 4).

<template #hint>Положите числа во множество. Начинайте отсчёт только с тех x, для которых x − 1 нет во множестве.</template>
<template #solution>

```python
def longest_consecutive(nums):
    s = set(nums)
    best = 0
    for x in s:
        if x - 1 not in s:          # x — начало последовательности
            length = 1
            while x + length in s:
                length += 1
            best = max(best, length)
    return best
```

Каждое число просматривается внутренним циклом не больше одного раза: **O(n)** в среднем.

</template>
</Task>

<Task n="5" title="Подмассивы с суммой k" level="hard">

Дан список целых чисел (могут быть отрицательные) и число `k`. Посчитайте количество непрерывных подмассивов с суммой `k`.

Пример: `a = [1, 2, 3, -2, 2]`, `k = 3` → `4` (`[1, 2]`, `[2, 3, -2]`, `[3]`, `[3, -2, 2]`).

<template #hint>Сумма подмассива a[i..j] равна prefix[j+1] − prefix[i]. Храните в словаре, сколько раз встречалась каждая префиксная сумма.</template>
<template #solution>

```python
from collections import defaultdict

def subarray_sum(a, k):
    count = 0
    prefix = 0
    seen = defaultdict(int)
    seen[0] = 1                     # пустой префикс
    for x in a:
        prefix += x
        count += seen[prefix - k]   # сколько префиксов дают сумму k до текущего места
        seen[prefix] += 1
    return count
```

**O(n)** времени и памяти. Перебор всех подмассивов дал бы **O(n²)**.

</template>
</Task>

<Task n="6" title="Своя хеш-таблица" level="hard">

Реализуйте класс `MyHashSet` для целых чисел с методами `add(x)`, `remove(x)`, `contains(x)` **без** использования `set` и `dict`. Используйте метод цепочек и перехеширование при коэффициенте заполнения больше 0,75.

<template #hint>Массив корзин-списков, индекс корзины x % len(buckets). При переполнении создайте вдвое больший массив и переложите элементы.</template>
<template #solution>

```python
class MyHashSet:
    def __init__(self):
        self.buckets = [[] for _ in range(8)]
        self.size = 0

    def _b(self, x):
        return self.buckets[hash(x) % len(self.buckets)]

    def add(self, x):
        b = self._b(x)
        if x not in b:
            b.append(x)
            self.size += 1
            if self.size > 0.75 * len(self.buckets):
                old = self.buckets
                self.buckets = [[] for _ in range(2 * len(old))]
                for bucket in old:
                    for y in bucket:
                        self._b(y).append(y)

    def remove(self, x):
        b = self._b(x)
        if x in b:
            b.remove(x)
            self.size -= 1

    def contains(self, x):
        return x in self._b(x)
```

Операции **O(1)** в среднем: средняя длина корзины не больше 0,75.

</template>
</Task>
