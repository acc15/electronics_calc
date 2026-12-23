#!/usr/bin/env python

import math
from sys import exit


def float_input(prompt: str, default: float) :
    v = input(f"{prompt} (default = {default}): ")
    return float(v) if v else default

def calculate_vbe(i_с: float):
    v_t = 0.025865
    v_be = v_t * math.log(i_с / 1e-13)
    return v_be

u = float_input("U", 5)

u_b = float_input("Ub", 1.3)
if u_b < 0.7:
    print("Ube should be >= 0.7V")
    exit(1)

i = float_input("current", 0.001)
beta = float_input("Beta", 100)

i_b = i / beta
i_div = float_input("voltage divider current", i_b * 10)

i_e = i_b + i
u_be = calculate_vbe(i)
u_e = u_b - u_be
r_e = u_e / i

r1 = (u - u_b) / (i_div + i_b)
r2 = u_b / i_div

print("Ube: ", u_be, "Ue: ", u_e, "Ib: ", i_b, "Ie: ", i_e, "Idiv: ", i_div, "Re: ", r_e, "R1: ", r1, "R2:", r2)

