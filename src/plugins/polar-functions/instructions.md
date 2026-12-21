# Polar Functions

You usually describe a point with `(x, y)`: how far across and how far up. **Polar coordinates** describe the same point differently: which **direction** to face, and how **far** to go. In this lesson you'll write a polar function, watch it get graphed two ways, and learn what happens when the distance is negative.

Click **Next** to continue.

## Polar coordinates

A polar point is written `(r, θ)`:

- `θ` (theta) is an **angle**, in radians, measured counterclockwise from the positive x-axis.
- `r` is the **distance** to travel along the ray at that angle.

If `r` is **negative**, you travel `|r|` units in the **opposite** direction, as if you walked backward.

To convert a polar point into `x` and `y`:

> x = r cos θ
> y = r sin θ

A **polar function** gives `r` as a function of the angle: `r = f(θ)`. Sweep θ through a range of angles, and the points `(r, θ)` trace out a curve.

## The code

A **function** `r(theta)` gives the distance for each angle. This one is a cardioid:

```js
function r(theta) {
    return 2 + 2 * Math.cos(theta);
}
```

```python
def r(theta):
    return 2 + 2 * math.cos(theta)
```

<Python>
`import math` at the top loads `math.cos`, `math.sin`, and `math.pi`.
</Python>

A **loop** steps the angle from `thetaStart` to `thetaEnd` in small, equal steps. For each angle it finds `radius`, then uses the formulas above to convert it to `x` and `y`. Every value is saved in a list:

```js
for (let i = 0; i <= numPoints; i++) {
    let theta = thetaStart + i * (thetaEnd - thetaStart) / numPoints;
    let radius = r(theta);

    thetas.push(theta);
    rs.push(radius);
    xs.push(radius * Math.cos(theta));
    ys.push(radius * Math.sin(theta));
}
```

```python
for i in range(numPoints + 1):
    theta = thetaStart + i * (thetaEnd - thetaStart) / numPoints
    radius = r(theta)

    thetas.append(theta)
    rs.append(radius)
    xs.append(radius * math.cos(theta))
    ys.append(radius * math.sin(theta))
```

The last line, `showPolar(thetas, rs, xs, ys)`, draws the graph. (The full program, including the empty lists, is in the editor.)

## Run it

Press the **Run** button.

You see the same function two ways:

- **Left:** `r` against `θ`, an ordinary graph. The horizontal axis is the angle, and the height is `r`.
- **Right:** the polar graph. The rings mark distances from the origin and the spokes mark angles. A dashed line shows the direction `θ`, and a solid segment shows the distance `r` along it.

A dot moves along both graphs at once as `θ` sweeps from 0 to 2π. Teal means `r` is positive, and purple means `r` is negative.

The bottom row shows the **Angle θ**, the value of **r**, the point **(x, y)**, and whether the **Distance From Origin** is increasing or decreasing.

The cardioid never has a negative `r`, and it touches the origin when θ = π, where `r` is 0.

## Step 1: A circle

Change the function so that `r` never changes:

```js
function r(theta) {
    return 3;
}
```

```python
def r(theta):
    return 3
```

Run it again.

**Look for:** a flat line on the left graph and a **circle** of radius 3 on the right. A constant distance in every direction makes a circle centered at the origin.

## Step 2: Negative r

Try this function:

```js
function r(theta) {
    return 1 + 2 * Math.cos(theta);
}
```

```python
def r(theta):
    return 1 + 2 * math.cos(theta)
```

Run it again.

**Look for:** the left graph dips below the axis between 2π/3 and 4π/3, and that part of the curve turns **purple**. On the polar graph those points are plotted on the *opposite* side of the origin from the dashed ray, which makes a small **inner loop**. Watch the solid segment flip around the origin as `r` crosses zero.

## Step 3: A rose

Try a rose curve:

```js
function r(theta) {
    return 3 * Math.cos(2 * theta);
}
```

```python
def r(theta):
    return 3 * math.cos(2 * theta)
```

Run it again.

**Look for:** four petals. Each time `r` goes through a full positive or negative bump on the left graph, the polar graph draws one petal. The purple petals are drawn where `r` is negative, on the opposite side from the angle.

Now try `3 * cos(3 * theta)`. An odd number multiplying θ gives that many petals, not double.

## Step 4: A spiral

Make `r` grow with the angle, and let the angle go around twice by changing `thetaEnd`:

```js
function r(theta) {
    return theta;
}

let thetaEnd = 4 * Math.PI;
```

```python
def r(theta):
    return theta

thetaEnd = 4 * math.pi
```

Run it again.

**Look for:** a **spiral**. The left graph is a straight line, `r = θ`, so the distance from the origin increases the whole time. That's why the **Distance From Origin** stat says "Increasing" throughout.

## Check your understanding

<Question>
At θ = π the function gives r = -2. Where is the point?
- [ ] 2 units to the left of the origin, at (-2, 0)
- [x] 2 units to the right of the origin, at (2, 0)
- [ ] 2 units below the origin, at (0, -2)
> θ = π points left, but a negative r moves in the opposite direction. Check with x = r cos θ = (-2)(-1) = 2 and y = r sin θ = 0.
</Question>

<Question>
Why does r = 1 + 2cos θ have an inner loop?
- [ ] The function is not continuous
- [x] For some angles r is negative, so those points are plotted on the opposite side of the origin
- [ ] The angle goes around twice
> r is negative when cos θ is less than -1/2, which is between 2π/3 and 4π/3. Those points are drawn opposite the angle, making the loop.
</Question>

<Question>
On a stretch where r is negative and increasing toward 0, what happens to the distance from the origin?
- [ ] It increases
- [x] It decreases
- [ ] It stays the same
> The distance is |r|. When r is negative and getting closer to 0, |r| is getting smaller, so the point moves toward the origin.
</Question>

## Wrap up

You wrote a polar function, converted its points to `x` and `y` with `x = r cos θ` and `y = r sin θ`, and saw how the graph of `r` against `θ` connects to the polar curve. When `r` is positive the point is in the direction of the angle, when `r` is negative it is opposite, and whether `|r|` is increasing or decreasing tells you whether the curve is moving away from or toward the origin.