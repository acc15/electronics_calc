#!/usr/bin/env python

print("Specify required voltages (empty line - stop)")

voltages: list[float] = []
rel_voltages: list[float] = []
while line := input():
    voltage = float(line)
    rel_voltages.append(voltage - (voltages[-1] if len(voltages) > 0 else 0))
    voltages.append(float(line))


known_value = float(input("Type known resistor value (Ohms): "))
known_index = int(input("Type known resistor index: "))
full_resistance = known_value * voltages[-1] / rel_voltages[known_index]

print("FULL R: ", full_resistance)
for i, v in enumerate(rel_voltages):
    print("V: ", voltages[i], "dV: ", v, "R: ", v / voltages[-1] * full_resistance)
