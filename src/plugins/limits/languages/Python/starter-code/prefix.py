# Hidden helper. Asks the student's approach function for x-values on each side of c, finds the student's f at each one and along the curve, and sends it all to the graph on the right.
import math


def _isNumber(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def drawLimit(f, c, approach):
    SPAN = 3  # how far the graph reaches on each side of c
    SAMPLES = 150  # curve points on each side
    NEAR = 1e-6  # the curve stops this far from c, so f(c) is never part of it

    if not callable(f):
        raise TypeError("drawLimit needs your function f as its first input.")
    if not _isNumber(c) or not math.isfinite(c):
        raise TypeError(f"drawLimit needs the x-value to approach as its second input, but it got {c!r}.")
    if not callable(approach):
        raise TypeError("drawLimit needs your approach function as its third input.")

    # f at x, or None where f isn't defined (dividing by 0, or the square root or log of a number it can't take).
    def heightAt(x):
        try:
            y = f(x)
        except (ZeroDivisionError, OverflowError):
            return None
        except ValueError as error:
            if "math domain error" in str(error) or "expected a" in str(error):
                return None
            raise
        if y is None:
            raise TypeError(f"f returned None for x = {x}. Make sure every path through f ends with a return line.")
        if isinstance(y, complex):
            return None
        if not _isNumber(y):
            raise TypeError(f"f should return a number, but for x = {x} it returned {y!r}.")
        return y if math.isfinite(y) else None

    def approachFrom(side):
        call = f"approach({c}, {side})"
        xs = approach(c, side)
        if xs is None:
            raise TypeError("approach returned None. Make sure it ends with return xs.")
        if not isinstance(xs, (list, tuple)):
            raise TypeError(f"approach should return a list of x-values, but {call} returned {xs!r}.")
        if len(xs) < 1 or len(xs) > 50:
            raise ValueError(f"approach should return from 1 to 50 x-values, but {call} returned {len(xs)}.")
        for x in xs:
            if not _isNumber(x) or not math.isfinite(x):
                raise TypeError(f"Every value in the list from approach should be a number, but one from {call} is {x!r}.")
            if x == c:
                raise ValueError(f"{call} includes {c} itself. A limit is about x-values close to {c}, not at {c}. If you divide distance many times, it gets too small for the computer to tell apart from 0, so use fewer passes.")
            if side * (x - c) < 0:
                raise ValueError(f"{call} should stay to the {'left' if side < 0 else 'right'} of {c}, but it includes {x}. Use c + side * distance.")
        return list(xs)

    # Curve samples from far to near, ending with two right next to c.
    def curveFrom(side):
        xs = [c + side * SPAN * (1 - i / SAMPLES) for i in range(SAMPLES)]
        xs += [c + side * 3 * NEAR, c + side * NEAR]
        return xs if side < 0 else xs[::-1]

    leftXs = approachFrom(-1)
    rightXs = approachFrom(1)
    curveLeft = curveFrom(-1)
    curveRight = curveFrom(1)
    show_limit(
        c, heightAt(c),
        leftXs, [heightAt(x) for x in leftXs], rightXs, [heightAt(x) for x in rightXs],
        curveLeft, [heightAt(x) for x in curveLeft], curveRight, [heightAt(x) for x in curveRight],
    )
