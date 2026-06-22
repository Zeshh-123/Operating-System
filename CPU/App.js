import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";

const algorithmOptions = [
  { key: "fcfs", label: "FCFS" },
  { key: "sjf", label: "SJF" },
  { key: "priority", label: "Priority" },
  { key: "rr", label: "Round Robin" },
];

const defaultProcesses = [
  { pid: "P1", arrival: "0", burst: "4", priority: "2" },
  { pid: "P2", arrival: "1", burst: "3", priority: "1" },
  { pid: "P3", arrival: "2", burst: "1", priority: "3" },
  { pid: "P4", arrival: "3", burst: "2", priority: "4" },
];

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const sortByOriginal = (a, b) => a.originalIndex - b.originalIndex;

function App() {
  const [processes, setProcesses] = useState(defaultProcesses);
  const [algorithm, setAlgorithm] = useState("fcfs");
  const [quantum, setQuantum] = useState("2");
  const [metrics, setMetrics] = useState([]);
  const [timeline, setTimeline] = useState([]);

  const updateProcess = (index, field, value) => {
    const next = [...processes];
    next[index] = { ...next[index], [field]: value };
    setProcesses(next);
  };

  const addProcess = () => {
    setProcesses((prev) => [
      ...prev,
      {
        pid: `P${prev.length + 1}`,
        arrival: "0",
        burst: "1",
        priority: "0",
      },
    ]);
  };

  const removeProcess = (index) => {
    setProcesses((prev) => prev.filter((_, idx) => idx !== index));
  };

  const resetProcesses = () => {
    setProcesses(defaultProcesses);
    setMetrics([]);
    setTimeline([]);
    setAlgorithm("fcfs");
    setQuantum("2");
  };

  const buildProcessList = () =>
    processes.map((process, index) => ({
      ...process,
      arrival: toNumber(process.arrival),
      burst: toNumber(process.burst),
      priority: toNumber(process.priority),
      originalIndex: index,
    }));

  const validate = (list) => {
    if (!list.length) return "Add at least one process.";
    for (const process of list) {
      if (!process.pid.trim()) return "Process ID cannot be empty.";
      if (process.arrival < 0 || Number.isNaN(process.arrival))
        return `Invalid arrival time for ${process.pid}`;
      if (process.burst <= 0 || Number.isNaN(process.burst))
        return `Invalid burst time for ${process.pid}`;
      if (Number.isNaN(process.priority))
        return `Invalid priority for ${process.pid}`;
    }
    if (algorithm === "rr" && toNumber(quantum) < 1)
      return "Round Robin quantum must be at least 1.";
    return "";
  };

  const scheduleFCFS = (list) => {
    const queue = [...list].sort(
      (a, b) => a.arrival - b.arrival || sortByOriginal(a, b),
    );
    let time = 0;
    const results = [];
    const chart = [];

    queue.forEach((process) => {
      const start = Math.max(time, process.arrival);
      const completion = start + process.burst;
      results.push({ ...process, start, completion });
      chart.push({ pid: process.pid, start, end: completion });
      time = completion;
    });

    return { results, chart };
  };

  const scheduleSJF = (list) => {
    const remaining = [...list];
    let time = 0;
    const results = [];
    const chart = [];

    while (remaining.length) {
      const available = remaining.filter((proc) => proc.arrival <= time);
      if (!available.length) {
        time = Math.min(...remaining.map((proc) => proc.arrival));
        continue;
      }

      available.sort(
        (a, b) =>
          a.burst - b.burst || a.arrival - b.arrival || sortByOriginal(a, b),
      );
      const current = available[0];
      const start = time;
      const completion = start + current.burst;
      results.push({ ...current, start, completion });
      chart.push({ pid: current.pid, start, end: completion });
      time = completion;
      remaining.splice(remaining.indexOf(current), 1);
    }

    return { results, chart };
  };

  const schedulePriority = (list) => {
    const remaining = [...list];
    let time = 0;
    const results = [];
    const chart = [];

    while (remaining.length) {
      const available = remaining.filter((proc) => proc.arrival <= time);
      if (!available.length) {
        time = Math.min(...remaining.map((proc) => proc.arrival));
        continue;
      }

      available.sort(
        (a, b) =>
          a.priority - b.priority ||
          a.arrival - b.arrival ||
          sortByOriginal(a, b),
      );
      const current = available[0];
      const start = time;
      const completion = start + current.burst;
      results.push({ ...current, start, completion });
      chart.push({ pid: current.pid, start, end: completion });
      time = completion;
      remaining.splice(remaining.indexOf(current), 1);
    }

    return { results, chart };
  };

  const scheduleRR = (list, quantumValue) => {
    const remaining = list.map((proc) => ({ ...proc, remaining: proc.burst }));
    const queue = [];
    let time = 0;
    const results = [];
    const chart = [];

    while (remaining.length) {
      remaining.forEach((proc) => {
        if (proc.arrival <= time && !queue.includes(proc)) {
          queue.push(proc);
        }
      });

      if (!queue.length) {
        time = Math.min(...remaining.map((proc) => proc.arrival));
        continue;
      }

      const current = queue.shift();
      const runTime = Math.min(current.remaining, quantumValue);
      const start = time;
      time += runTime;
      current.remaining -= runTime;
      chart.push({ pid: current.pid, start, end: time });

      remaining.forEach((proc) => {
        if (
          proc.arrival <= time &&
          !queue.includes(proc) &&
          proc !== current &&
          proc.remaining > 0
        ) {
          queue.push(proc);
        }
      });

      if (current.remaining > 0) {
        queue.push(current);
      } else {
        current.completion = time;
        results.push(current);
        remaining.splice(remaining.indexOf(current), 1);
      }
    }

    return { results, chart };
  };

  const runSimulation = () => {
    const list = buildProcessList();
    const error = validate(list);
    if (error) {
      Alert.alert("Validation error", error);
      return;
    }

    let generated;
    if (algorithm === "fcfs") {
      generated = scheduleFCFS(list);
    } else if (algorithm === "sjf") {
      generated = scheduleSJF(list);
    } else if (algorithm === "priority") {
      generated = schedulePriority(list);
    } else {
      generated = scheduleRR(list, toNumber(quantum));
    }

    const computed = generated.results.map((proc) => ({
      ...proc,
      turnaround: proc.completion - proc.arrival,
      waiting: proc.completion - proc.arrival - proc.burst,
    }));

    setMetrics(computed);
    setTimeline(generated.chart);
  };

  const average = (values) =>
    values.length
      ? (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(
          2,
        )
      : "0.00";

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>CPU Scheduling Simulator</Text>
        <Text style={styles.description}>
          Compare FCFS, SJF, Priority, and Round Robin scheduling algorithms.
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Algorithm</Text>
          <View style={styles.buttonsRow}>
            {algorithmOptions.map((option) => (
              <TouchableOpacity
                key={option.key}
                style={[
                  styles.optionButton,
                  algorithm === option.key && styles.optionButtonActive,
                ]}
                onPress={() => setAlgorithm(option.key)}
              >
                <Text
                  style={[
                    styles.optionText,
                    algorithm === option.key && styles.optionTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {algorithm === "rr" && (
            <View style={styles.inlineInput}>
              <Text style={styles.label}>Quantum</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={quantum}
                onChangeText={setQuantum}
              />
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Processes</Text>
          {processes.map((process, index) => (
            <View key={`${process.pid}-${index}`} style={styles.row}>
              <View style={styles.rowField}>
                <Text style={styles.label}>Process</Text>
                <TextInput
                  style={styles.input}
                  value={process.pid}
                  onChangeText={(value) => updateProcess(index, "pid", value)}
                />
              </View>
              <View style={styles.rowField}>
                <Text style={styles.label}>Arrival</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={process.arrival}
                  onChangeText={(value) =>
                    updateProcess(index, "arrival", value)
                  }
                />
              </View>
              <View style={styles.rowField}>
                <Text style={styles.label}>Burst</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={process.burst}
                  onChangeText={(value) => updateProcess(index, "burst", value)}
                />
              </View>
              <View style={styles.rowField}>
                <Text style={styles.label}>Priority</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={process.priority}
                  onChangeText={(value) =>
                    updateProcess(index, "priority", value)
                  }
                />
              </View>
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removeProcess(index)}
              >
                <Text style={styles.removeText}>Remove</Text>
              </TouchableOpacity>
            </View>
          ))}

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionButton} onPress={addProcess}>
              <Text style={styles.actionButtonText}>Add Process</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={resetProcesses}
            >
              <Text style={styles.actionButtonText}>Reset</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity style={styles.simulateButton} onPress={runSimulation}>
          <Text style={styles.simulateText}>Simulate</Text>
        </TouchableOpacity>

        {metrics.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Results</Text>
            <View style={styles.summaryRow}>
              <View style={styles.card}>
                <Text style={styles.cardValue}>
                  {average(metrics.map((proc) => proc.turnaround))}
                </Text>
                <Text style={styles.cardLabel}>Avg Turnaround</Text>
              </View>
              <View style={styles.card}>
                <Text style={styles.cardValue}>
                  {average(metrics.map((proc) => proc.waiting))}
                </Text>
                <Text style={styles.cardLabel}>Avg Waiting</Text>
              </View>
            </View>

            <View style={styles.tableHeader}>
              {["PID", "Arr", "Burst", "Prio", "Comp", "TAT", "Wait"].map(
                (title) => (
                  <Text key={title} style={styles.tableCellHeader}>
                    {title}
                  </Text>
                ),
              )}
            </View>
            {metrics.map((process) => (
              <View
                key={`${process.pid}-${process.completion}`}
                style={styles.tableRow}
              >
                <Text style={styles.tableCell}>{process.pid}</Text>
                <Text style={styles.tableCell}>{process.arrival}</Text>
                <Text style={styles.tableCell}>{process.burst}</Text>
                <Text style={styles.tableCell}>{process.priority}</Text>
                <Text style={styles.tableCell}>{process.completion}</Text>
                <Text style={styles.tableCell}>{process.turnaround}</Text>
                <Text style={styles.tableCell}>{process.waiting}</Text>
              </View>
            ))}

            <Text style={styles.ganttTitle}>Gantt Chart</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.ganttContainer}
            >
              {timeline.map((segment, index) => (
                <View key={`${segment.pid}-${index}`} style={styles.ganttBlock}>
                  <Text style={styles.ganttText}>{segment.pid}</Text>
                  <Text style={styles.ganttTime}>
                    {segment.start} - {segment.end}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0b1222",
  },
  content: {
    padding: 20,
    paddingBottom: 32,
  },
  title: {
    fontSize: 26,
    color: "#f8fafc",
    fontWeight: "700",
    marginBottom: 10,
  },
  description: {
    color: "#cbd5e1",
    marginBottom: 24,
    lineHeight: 22,
  },
  section: {
    marginBottom: 24,
    backgroundColor: "#111827",
    borderRadius: 18,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#e2e8f0",
    marginBottom: 14,
  },
  buttonsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  optionButton: {
    backgroundColor: "#1f2937",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginRight: 10,
    marginBottom: 10,
  },
  optionButtonActive: {
    backgroundColor: "#2563eb",
  },
  optionText: {
    color: "#cbd5e1",
    fontWeight: "600",
  },
  optionTextActive: {
    color: "white",
  },
  inlineInput: {
    marginTop: 14,
  },
  label: {
    color: "#94a3b8",
    marginBottom: 8,
    fontSize: 13,
  },
  input: {
    backgroundColor: "#0f172a",
    borderColor: "#334155",
    borderWidth: 1,
    borderRadius: 14,
    color: "white",
    paddingHorizontal: 12,
    paddingVertical: 10,
    minWidth: 72,
  },
  row: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: "#1e293b",
    borderRadius: 16,
  },
  rowField: {
    marginBottom: 12,
  },
  removeButton: {
    marginTop: 4,
    alignSelf: "flex-start",
  },
  removeText: {
    color: "#f87171",
    fontWeight: "700",
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  actionButton: {
    flex: 1,
    backgroundColor: "#2563eb",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  secondaryButton: {
    backgroundColor: "#334155",
  },
  actionButtonText: {
    color: "white",
    fontWeight: "700",
  },
  simulateButton: {
    backgroundColor: "#22c55e",
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 24,
  },
  simulateText: {
    color: "#0f172a",
    fontWeight: "800",
    fontSize: 16,
  },
  summaryRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 18,
  },
  card: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderRadius: 16,
    padding: 14,
  },
  cardValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "white",
    marginBottom: 6,
  },
  cardLabel: {
    color: "#94a3b8",
  },
  tableHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  tableCellHeader: {
    color: "#94a3b8",
    flex: 1,
    textAlign: "center",
    fontWeight: "700",
    fontSize: 12,
  },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  tableCell: {
    color: "#e2e8f0",
    flex: 1,
    textAlign: "center",
    fontSize: 12,
  },
  ganttTitle: {
    color: "#e2e8f0",
    fontWeight: "700",
    marginTop: 10,
    marginBottom: 10,
  },
  ganttContainer: {
    flexDirection: "row",
    gap: 10,
    paddingBottom: 10,
  },
  ganttBlock: {
    backgroundColor: "#2563eb",
    borderRadius: 14,
    padding: 14,
    minWidth: 90,
    alignItems: "center",
  },
  ganttText: {
    color: "white",
    fontWeight: "700",
    marginBottom: 6,
  },
  ganttTime: {
    color: "#cbd5e1",
    fontSize: 12,
  },
});

export default App;
