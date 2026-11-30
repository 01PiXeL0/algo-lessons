# Деревья: практика

Используйте класс узла:

```python
class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value = value
        self.left = left
        self.right = right
```

<Task n="1" title="Высота дерева" level="easy">

Напишите функцию `height(root)`, которая возвращает высоту двоичного дерева: число рёбер на самом длинном пути от корня до листа. У пустого дерева высота `-1`, у дерева из одного узла `0`.

<template #hint>Высота узла = 1 + максимум из высот левого и правого поддеревьев.</template>
<template #solution>

```python
def height(node):
    if node is None:
        return -1
    return 1 + max(height(node.left), height(node.right))
```

**O(n)** времени, **O(h)** памяти на рекурсию.

</template>
</Task>

<Task n="2" title="Сумма листьев" level="easy">

Посчитайте сумму значений всех листьев двоичного дерева.

<template #hint>Лист — узел, у которого оба ребёнка равны None.</template>
<template #solution>

```python
def leaf_sum(node):
    if node is None:
        return 0
    if node.left is None and node.right is None:
        return node.value
    return leaf_sum(node.left) + leaf_sum(node.right)
```

**O(n)**.

</template>
</Task>

<Task n="3" title="Проверка BST" level="medium">

Проверьте, является ли двоичное дерево деревом поиска (все ключи различны).

Обратите внимание: недостаточно проверить, что `left.value < node.value < right.value` для каждого узла. В дереве ниже это условие выполнено для каждого узла, но дерево — не BST: ключ 4 лежит в правом поддереве корня 5, хотя все ключи там должны быть больше 5.

```
    5
   / \
  1   6
     / \
    4   7
```

<template #hint>Передавайте в рекурсию допустимый диапазон (low, high) для ключей поддерева.</template>
<template #solution>

```python
def is_bst(node, low=float('-inf'), high=float('inf')):
    if node is None:
        return True
    if not (low < node.value < high):
        return False
    return (is_bst(node.left, low, node.value) and
            is_bst(node.right, node.value, high))
```

Другой способ: симметричный обход должен давать строго возрастающую последовательность. Оба решения **O(n)**.

</template>
</Task>

<Task n="4" title="k-й наименьший элемент BST" level="medium">

Найдите `k`-й по величине наименьший ключ в двоичном дереве поиска (`k` начинается с 1).

<template #hint>Симметричный обход выдаёт ключи по возрастанию. Остановитесь на k-м.</template>
<template #solution>

```python
def kth_smallest(root, k):
    stack, node = [], root
    while stack or node:
        while node:                 # спускаемся влево до упора
            stack.append(node)
            node = node.left
        node = stack.pop()
        k -= 1
        if k == 0:
            return node.value
        node = node.right
    return None
```

Итеративный симметричный обход: **O(h + k)** времени, **O(h)** памяти.

</template>
</Task>

<Task n="5" title="Наименьший общий предок в BST" level="medium">

Даны BST и два ключа `p` и `q`, которые в нём есть. Найдите их наименьшего общего предка: самый глубокий узел, у которого в поддереве есть и `p`, и `q` (узел считается предком самого себя).

<template #hint>Если оба ключа меньше узла — идите влево; если оба больше — вправо; иначе текущий узел и есть ответ.</template>
<template #solution>

```python
def lca(root, p, q):
    node = root
    while node:
        if p < node.value and q < node.value:
            node = node.left
        elif p > node.value and q > node.value:
            node = node.right
        else:
            return node
```

**O(h)** времени, **O(1)** памяти.

</template>
</Task>

<Task n="6" title="k наибольших элементов" level="hard">

Дан поток из `n` чисел. Найдите `k` наибольших за `O(n log k)` времени и `O(k)` памяти (нельзя сортировать весь поток).

Пример: `[5, 1, 9, 3, 7, 2]`, `k = 3` → `[9, 7, 5]`.

<template #hint>Держите min-кучу размера k. Если новое число больше минимума кучи, замените минимум.</template>
<template #solution>

```python
import heapq

def top_k(stream, k):
    heap = []
    for x in stream:
        if len(heap) < k:
            heapq.heappush(heap, x)
        elif x > heap[0]:
            heapq.heapreplace(heap, x)   # извлечь минимум и вставить x
    return sorted(heap, reverse=True)
```

Каждая операция с кучей размера `k` стоит **O(log k)**, всего **O(n log k)**.

</template>
</Task>
