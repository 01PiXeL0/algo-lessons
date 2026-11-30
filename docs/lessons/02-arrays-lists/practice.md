# Массивы и связные списки: практика

Для задач со связным списком используйте класс узла:

```python
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next
```

<Task n="1" title="Разворот массива на месте" level="easy">

Напишите функцию `reverse_in_place(a)`, которая разворачивает список `a` без создания нового списка и без `a.reverse()` и срезов.

Пример: `[1, 2, 3, 4]` → `[4, 3, 2, 1]`.

<template #hint>Два индекса с концов, меняйте элементы местами и сдвигайте индексы навстречу.</template>
<template #solution>

```python
def reverse_in_place(a):
    i, j = 0, len(a) - 1
    while i < j:
        a[i], a[j] = a[j], a[i]
        i += 1
        j -= 1
```

Время **O(n)**, дополнительная память **O(1)**.

</template>
</Task>

<Task n="2" title="Длина и сумма списка" level="easy">

Напишите функции `length(head)` и `total(head)`, которые возвращают число узлов и сумму значений односвязного списка.

<template #hint>Идите по ссылкам next, пока узел не станет None.</template>
<template #solution>

```python
def length(head):
    n = 0
    while head:
        n += 1
        head = head.next
    return n

def total(head):
    s = 0
    while head:
        s += head.value
        head = head.next
    return s
```

Обе функции **O(n)** времени и **O(1)** памяти.

</template>
</Task>

<Task n="3" title="Удаление дубликатов из отсортированного массива" level="medium">

Дан отсортированный список `a`. Удалите повторы **на месте** и верните новую длину `k`: первые `k` элементов должны быть уникальными в исходном порядке. Дополнительная память `O(1)`.

Пример: `[1, 1, 2, 3, 3, 3, 4]` → `k = 4`, начало списка `[1, 2, 3, 4, ...]`.

<template #hint>Один указатель читает элементы, второй показывает, куда записать следующий уникальный.</template>
<template #solution>

```python
def dedup(a):
    if not a:
        return 0
    k = 1                          # a[0..k-1] — уже уникальные
    for i in range(1, len(a)):
        if a[i] != a[k - 1]:
            a[k] = a[i]
            k += 1
    return k
```

**O(n)** времени, **O(1)** памяти.

</template>
</Task>

<Task n="4" title="Разворот связного списка" level="medium">

Напишите функцию `reverse(head)`, которая разворачивает односвязный список и возвращает новую голову. Новые узлы создавать нельзя.

Пример: `1 → 2 → 3 → None` → `3 → 2 → 1 → None`.

<template #hint>Храните три ссылки: предыдущий узел, текущий и следующий. На каждом шаге перенаправляйте current.next на prev.</template>
<template #solution>

```python
def reverse(head):
    prev = None
    while head:
        nxt = head.next
        head.next = prev
        prev = head
        head = nxt
    return prev
```

**O(n)** времени, **O(1)** памяти. Рекурсивное решение тоже верное, но тратит **O(n)** памяти на стек вызовов.

</template>
</Task>

<Task n="5" title="Слияние двух отсортированных списков" level="medium">

Даны головы двух отсортированных по возрастанию односвязных списков. Слейте их в один отсортированный список, переиспользуя существующие узлы.

Пример: `1 → 4 → 7` и `2 → 3 → 8` → `1 → 2 → 3 → 4 → 7 → 8`.

<template #hint>Заведите фиктивный узел dummy и указатель tail на конец результата. Каждый раз присоединяйте меньший из двух текущих узлов.</template>
<template #solution>

```python
def merge(a, b):
    dummy = tail = Node(0)
    while a and b:
        if a.value <= b.value:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b        # остаток одного из списков
    return dummy.next
```

**O(n + m)** времени, **O(1)** дополнительной памяти. Эта процедура — основа сортировки слиянием.

</template>
</Task>

<Task n="6" title="k-й узел с конца" level="hard">

Найдите `k`-й с конца узел односвязного списка **за один проход**. Длина списка заранее неизвестна. Если узлов меньше `k`, верните `None`.

Пример: `1 → 2 → 3 → 4 → 5`, `k = 2` → узел со значением `4`.

<template #hint>Сначала продвиньте первый указатель на k шагов вперёд, затем двигайте оба указателя одновременно.</template>
<template #solution>

```python
def kth_from_end(head, k):
    fast = head
    for _ in range(k):
        if fast is None:
            return None
        fast = fast.next
    slow = head
    while fast:
        slow = slow.next
        fast = fast.next
    return slow
```

Между указателями всё время `k` узлов, поэтому когда `fast` дойдёт до конца, `slow` окажется на `k`-м узле с конца. **O(n)** времени, **O(1)** памяти.

</template>
</Task>
