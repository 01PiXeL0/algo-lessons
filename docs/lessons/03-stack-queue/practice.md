# Стеки и очереди: практика

<Task n="1" title="Разворот строки стеком" level="easy">

Разверните строку, используя стек (без срезов `[::-1]` и `reversed`).

Пример: `'алгоритм'` → `'мтирогла'`.

<template #hint>Положите все символы в стек, затем снимайте их по одному.</template>
<template #solution>

```python
def reverse_string(s):
    stack = []
    for ch in s:
        stack.append(ch)
    out = []
    while stack:
        out.append(stack.pop())
    return ''.join(out)
```

**O(n)** времени и памяти.

</template>
</Task>

<Task n="2" title="Правильные скобки" level="easy">

Строка содержит символы `()[]{}`. Определите, является ли она правильной скобочной последовательностью.

Примеры: `'([]{})'` → `True`, `'(]'` → `False`, `'(('` → `False`.

<template #hint>Открывающие скобки кладите в стек. Закрывающая должна совпасть по типу с вершиной стека. В конце стек должен быть пуст.</template>
<template #solution>

```python
def is_balanced(s):
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []
    for ch in s:
        if ch in '([{':
            stack.append(ch)
        elif not stack or stack.pop() != pairs[ch]:
            return False
    return not stack
```

**O(n)** времени, **O(n)** памяти в худшем случае.

</template>
</Task>

<Task n="3" title="Стек с минимумом" level="medium">

Реализуйте класс `MinStack` с операциями `push(x)`, `pop()`, `top()` и `get_min()`. Все операции должны работать за `O(1)`.

<template #hint>Храните во втором стеке текущий минимум для каждого уровня.</template>
<template #solution>

```python
class MinStack:
    def __init__(self):
        self.items = []
        self.mins = []

    def push(self, x):
        self.items.append(x)
        self.mins.append(x if not self.mins else min(x, self.mins[-1]))

    def pop(self):
        self.mins.pop()
        return self.items.pop()

    def top(self):
        return self.items[-1]

    def get_min(self):
        return self.mins[-1]
```

Все операции **O(1)**, память **O(n)**.

</template>
</Task>

<Task n="4" title="Вычисление выражения в ОПЗ" level="medium">

Дан список токенов выражения в обратной польской записи. Операции: `+ - * /` (деление целочисленное с отбрасыванием дробной части к нулю). Вычислите результат.

Пример: `['2', '1', '+', '3', '*']` → `9`; `['4', '13', '5', '/', '+']` → `6`.

<template #hint>Числа кладите в стек. Встретив операцию, снимите два числа (сначала правый операнд!) и положите результат.</template>
<template #solution>

```python
def eval_rpn(tokens):
    stack = []
    for t in tokens:
        if t in '+-*/' and len(t) == 1:
            b, a = stack.pop(), stack.pop()
            if t == '+': stack.append(a + b)
            elif t == '-': stack.append(a - b)
            elif t == '*': stack.append(a * b)
            else: stack.append(int(a / b))   # отбрасывание к нулю
        else:
            stack.append(int(t))
    return stack[0]
```

**O(n)** времени и памяти. Ловушка: `a // b` в Python округляет вниз, и для `-7 // 2` даст `-4`, а не `-3`.

</template>
</Task>

<Task n="5" title="Скользящее окно: максимум" level="hard">

Дан список `a` и число `k`. Для каждого окна из `k` подряд идущих элементов найдите максимум. Решение должно работать за `O(n)`.

Пример: `a = [1, 3, -1, -3, 5, 3, 6, 7]`, `k = 3` → `[3, 3, 5, 5, 6, 7]`.

<template #hint>Храните в deque индексы элементов в порядке убывания значений. Перед добавлением нового элемента удаляйте с конца все меньшие. Слева удаляйте индексы, вышедшие из окна.</template>
<template #solution>

```python
from collections import deque

def max_sliding_window(a, k):
    dq = deque()            # индексы; значения a[dq[i]] убывают
    result = []
    for i, x in enumerate(a):
        while dq and a[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()    # вышел из окна
        if i >= k - 1:
            result.append(a[dq[0]])
    return result
```

Каждый индекс добавляется и удаляется не больше одного раза: **O(n)** времени, **O(k)** памяти.

</template>
</Task>
