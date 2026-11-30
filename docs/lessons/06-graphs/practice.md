# Графы: практика

Если не сказано иное, граф задан словарём списков смежности: `graph = {вершина: [соседи]}`.

<Task n="1" title="Есть ли путь" level="easy">

Дан неориентированный граф и две вершины `s` и `t`. Проверьте, есть ли путь из `s` в `t`.

<template #hint>Запустите BFS или DFS из s и проверьте, попала ли t в посещённые.</template>
<template #solution>

```python
from collections import deque

def has_path(graph, s, t):
    seen = {s}
    q = deque([s])
    while q:
        u = q.popleft()
        if u == t:
            return True
        for v in graph.get(u, []):
            if v not in seen:
                seen.add(v)
                q.append(v)
    return False
```

**O(V + E)**.

</template>
</Task>

<Task n="2" title="Количество островов" level="medium">

Дана карта из символов `'1'` (суша) и `'0'` (вода). Остров — группа клеток суши, соединённых по горизонтали или вертикали. Посчитайте острова.

```python
grid = [
    "11000",
    "11000",
    "00100",
    "00011",
]   # ответ: 3
```

<template #hint>Сетка — это неявный граф: соседи клетки — четыре клетки вокруг. Запускайте обход из каждой непосещённой клетки суши.</template>
<template #solution>

```python
def count_islands(grid):
    rows, cols = len(grid), len(grid[0])
    seen = set()
    islands = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == '1' and (r, c) not in seen:
                islands += 1
                stack = [(r, c)]
                seen.add((r, c))
                while stack:
                    y, x = stack.pop()
                    for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                        if 0 <= ny < rows and 0 <= nx < cols and grid[ny][nx] == '1' and (ny, nx) not in seen:
                            seen.add((ny, nx))
                            stack.append((ny, nx))
    return islands
```

Каждая клетка посещается один раз: **O(rows · cols)**.

</template>
</Task>

<Task n="3" title="Кратчайший путь в лабиринте" level="medium">

Лабиринт задан строками: `'.'` — проход, `'#'` — стена. Найдите длину кратчайшего пути (в шагах) из левого верхнего угла в правый нижний. Ходить можно в четыре стороны. Если пути нет, верните `-1`.

```python
maze = [
    "..#.",
    "#...",
    "..#.",
    "#...",
]   # ответ: 6
```

<template #hint>BFS по клеткам. Расстояние до соседа = расстояние до текущей клетки + 1.</template>
<template #solution>

```python
from collections import deque

def shortest_maze(maze):
    rows, cols = len(maze), len(maze[0])
    if maze[0][0] == '#' or maze[-1][-1] == '#':
        return -1
    dist = {(0, 0): 0}
    q = deque([(0, 0)])
    while q:
        y, x = q.popleft()
        if (y, x) == (rows - 1, cols - 1):
            return dist[(y, x)]
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < rows and 0 <= nx < cols and maze[ny][nx] == '.' and (ny, nx) not in dist:
                dist[(ny, nx)] = dist[(y, x)] + 1
                q.append((ny, nx))
    return -1
```

**O(rows · cols)**. DFS здесь не подойдёт: он найдёт какой-то путь, но не обязательно кратчайший.

</template>
</Task>

<Task n="4" title="Порядок прохождения курсов" level="medium">

Есть `n` курсов с номерами от 0 до `n − 1` и список пар `(a, b)`: курс `a` нужно пройти до курса `b`. Верните порядок прохождения всех курсов или `None`, если это невозможно.

Пример: `n = 4`, `[(0, 1), (0, 2), (1, 3), (2, 3)]` → `[0, 1, 2, 3]` (или `[0, 2, 1, 3]`).

<template #hint>Это топологическая сортировка. Алгоритм Кана: считайте входящие степени, начинайте с вершин степени 0.</template>
<template #solution>

```python
from collections import deque

def course_order(n, prereq):
    graph = [[] for _ in range(n)]
    indeg = [0] * n
    for a, b in prereq:
        graph[a].append(b)
        indeg[b] += 1
    q = deque(i for i in range(n) if indeg[i] == 0)
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in graph[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return order if len(order) == n else None
```

**O(V + E)**. Если в зависимостях есть цикл, часть вершин никогда не получит степень 0, и функция вернёт `None`.

</template>
</Task>

<Task n="5" title="Сетевая задержка" level="hard">

Сеть из `n` узлов (от 1 до `n`). Дан список `(u, v, w)`: сигнал идёт от `u` к `v` за `w` миллисекунд. Сигнал отправлен из узла `k`. За какое время он дойдёт до всех узлов? Если до какого-то узла не дойдёт, верните `-1`.

Пример: `times = [(2, 1, 1), (2, 3, 1), (3, 4, 1)]`, `n = 4`, `k = 2` → `2`.

<template #hint>Алгоритм Дейкстры из k. Ответ — максимальное из кратчайших расстояний.</template>
<template #solution>

```python
import heapq
from collections import defaultdict

def network_delay(times, n, k):
    graph = defaultdict(list)
    for u, v, w in times:
        graph[u].append((v, w))
    dist = {k: 0}
    heap = [(0, k)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in graph[u]:
            if d + w < dist.get(v, float('inf')):
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return max(dist.values()) if len(dist) == n else -1
```

**O((V + E) log V)**.

</template>
</Task>
