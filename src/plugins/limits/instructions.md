# Limits

What is 0 divided by 0? It has no answer, so some functions have a point missing from their graph. A **limit** tells you what height the graph is heading for there anyway. You'll write a **loop** that builds a list of x-values closing in on the missing point from both sides.

Click **Next** to continue.

## Getting close without arriving

Look at this function:

> f(x) = (x² − 4) / (x − 2)

At x = 2 the top and the bottom are both 0, so f(2) is **undefined**. At every other x-value, f works fine.

The **limit** of f(x) as x approaches 2 is the number that f(x) gets as close as you like to when x gets close enough to 2, without being equal to 2. You can come at 2 from two sides:

- From the **left**, with x-values less than 2. The height you head for is the **left-hand limit**, written with x → 2⁻.
- From the **right**, with x-values greater than 2. That's the **right-hand limit**, written with x → 2⁺.

If both one-sided limits exist and are the same number, that number is the limit. If they're different, the limit **does not exist**.

## A function that closes in

Here is the main part of your code:

```js
function f(x) {
    return (x * x - 4) / (x - 2);
}

function approach(c, side) {
    let xs = [];
    let distance = 1;
    xs.push(c + side * distance);
    return xs;
}
```

```python
def f(x):
    return (x * x - 4) / (x - 2)

def approach(c, side):
    xs = []
    distance = 1
    xs.append(c + side * distance)
    return xs
```

- `f` is the function you're studying.
- `approach` returns a list of x-values near `c`. When `side` is `-1`, `c + side * distance` is to the left of c. When `side` is `1`, it's to the right. Right now the list has only one x-value, a distance of 1 away.
- The last line, `drawLimit(f, 2, approach)`, graphs f near x = 2. It calls `approach` once for each side, then finds f at every x-value in the two lists.

## Run it

Press the **Run** button.

The gray curve is the graph of f. It's a straight line with a **hole**, the open circle at x = 2, where f is undefined.

The pink dot is your x-value from the left, and the teal dot is your x-value from the right. The tables beside the graph show f at each one: f(1) = 3 and f(3) = 5.

The bottom row shows the last value **From Left** and **From Right**, the **Gap** between them, and **f(2)**. The gap is 2, so these x-values are too far from 2 to tell you much.

## Step 1: Get closer with a loop

Add more x-values, each one half as far from c as the one before. Replace the `push` or `append` line inside `approach` with this loop:

```js
    for (let i = 0; i < 6; i++) {
        xs.push(c + side * distance);
        distance = distance / 2;
    }
```

```python
    for i in range(6):
        xs.append(c + side * distance)
        distance = distance / 2
```

Each pass adds one x-value to the list, then cuts `distance` in half for the next pass.

Run it again.

**Look for:** each new dot lands closer to the hole. The two dotted lines mark the height of the newest dot on each side, and they move toward the same height. **From Left** ends at 3.96875 and **From Right** at 4.03125. The gap shrinks to 0.0625.

## Step 2: Close in faster

Change the `2` in the last line of the loop to `10`:

```js
        distance = distance / 10;
```

```python
        distance = distance / 10
```

Run it again.

**Look for:** the last x-values are 1.99999 and 2.00001. **From Left** is 3.99999, **From Right** is 4.00001, and the gap is only 0.00002.

Both sides are heading for 4, so the table suggests that the limit is 4, even though **f(2)** still says undefined.

Algebra can show it is exactly 4: x² − 4 = (x − 2)(x + 2), so f(x) = x + 2 whenever x isn't 2. Plugging 2 into x + 2 gives 4, so as x approaches 2, f(x) approaches 4.

## Step 3: Put a point in the wrong place

What if f(2) has a value, but not the one the graph is heading for? Replace the whole function `f` with this one:

```js
function f(x) {
    if (x === 2) {
        return 1;
    } else {
        return x + 2;
    }
}
```

```python
def f(x):
    if x == 2:
        return 1
    else:
        return x + 2
```

Run it again.

**Look for:** a dark dot at height 1, below the hole. **f(2)** is now 1, but **From Left** and **From Right** haven't changed. The limit is still 4.

The limit depends only on what f does *near* 2, not on what it does *at* 2. A function is **continuous** at c when f(c) is defined, the limit exists, and the two are equal. Here they're 1 and 4, so f isn't continuous at 2. Because changing one point would fix it, this is a **removable discontinuity**.

The hole we started with was a removable discontinuity too, since setting f(2) = 4 would fill it.

## Step 4: Make the graph jump

Now give f one rule to the left of 2 and another from 2 on. Replace the whole function `f` again:

```js
function f(x) {
    if (x < 2) {
        return x + 1;
    } else {
        return 7 - x;
    }
}
```

```python
def f(x):
    if x < 2:
        return x + 1
    else:
        return 7 - x
```

Run it again.

**Look for:** the pink dots head for the open circle at 3, and the teal dots head for the dark dot at 5. **From Left** is 2.99999 and **From Right** is 4.99999, so the gap stays at 2 however close you get.

The left-hand limit is 3 and the right-hand limit is 5. They're different, so the limit as x approaches 2 does not exist. This is a **jump discontinuity**. It doesn't matter that f(2) = 5 is defined.

## Check your understanding

<Question>
In Step 3, f(x) was x + 2 everywhere except at x = 2, where we set f(2) = 1. What is the limit of f(x) as x approaches 2?
- [ ] 1, because f(2) = 1
- [x] 4, because f(x) gets close to 4 from both sides of 2
- [ ] It does not exist, because f isn't continuous at 2
> The limit depends on the values of f near 2, not on f(2). Near 2, f(x) is x + 2, which gets close to 4. Since f(2) is 1 instead of 4, f isn't continuous there, but the limit still exists.
</Question>

<Question>
In Step 2, f(2) was undefined, but both sides headed for 4. Suppose g(3) is undefined too, and g(x) heads for 6 from both sides of 3. What do we know about g?
- [ ] The limit as x approaches 3 is 6, so g(3) = 6
- [ ] The limit as x approaches 3 does not exist, because g(3) is undefined
- [x] The limit as x approaches 3 is 6, and g(3) is still undefined
> Both one-sided limits are 6, so the limit is 6. That tells us where g is heading near 3, but it doesn't give g a value at 3.
</Question>

<Question>
In Step 4, f(x) was x + 1 to the left of 2 and 7 - x from 2 on, so the graph jumped from 3 to 5. Which rule could replace 7 - x so that the limit as x approaches 2 exists?
- [x] 2 * x - 1
- [ ] 3 - x
- [ ] x + 3
> The left side heads for 3, so the right side has to head for 3 too. At x = 2, 2 * x - 1 is 3, but 3 - x is 1 and x + 3 is 5.
</Question>

## Wrap up

You wrote `approach`, a function whose for loop builds a list of x-values that close in on c, one side at a time. When f(x) headed for the same height from both sides, that height was the limit, even with a hole at c or a point in the wrong place. When the two sides headed for different heights, the limit did not exist.
