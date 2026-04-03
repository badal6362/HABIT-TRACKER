(function () {
  "use strict";

  var state = {
    weeklyChart: null,
    ratioChart: null,
    elements: {}
  };

  function getThemeColors() {
    var styles = getComputedStyle(document.documentElement);

    return {
      text: styles.getPropertyValue("--text-primary").trim() || "#1b2230",
      muted: styles.getPropertyValue("--text-muted").trim() || "#6a7283",
      grid: styles.getPropertyValue("--chart-grid").trim() || "rgba(27, 34, 48, 0.11)",
      primary: styles.getPropertyValue("--primary").trim() || "#ff7b54",
      accent: styles.getPropertyValue("--accent").trim() || "#00a89b",
      secondary: styles.getPropertyValue("--secondary").trim() || "#12355b",
      violet: styles.getPropertyValue("--violet").trim() || "#7c3aed",
      success: styles.getPropertyValue("--success").trim() || "#2d9c73"
    };
  }

  function hasAnyData(values) {
    return Array.isArray(values) && values.some(function (value) {
      return Number(value) > 0;
    });
  }

  function setChartEmptyState(canvas, shouldShow, message) {
    if (!canvas) {
      return;
    }

    var card = canvas.closest(".chart-card");
    if (!card) {
      return;
    }

    var element = card.querySelector(".chart-empty-state");
    if (!element) {
      element = document.createElement("p");
      element.className = "chart-empty-state";
      card.appendChild(element);
    }

    element.textContent = message || "Not enough data yet.";
    element.hidden = !shouldShow;
  }

  function getFallbackContainer(canvas) {
    if (!canvas) {
      return null;
    }

    var card = canvas.closest(".chart-card");
    if (!card) {
      return null;
    }

    var fallback = card.querySelector(".chart-fallback");
    if (!fallback) {
      fallback = document.createElement("div");
      fallback.className = "chart-fallback";
      card.appendChild(fallback);
    }

    return fallback;
  }

  function renderFallbackBars(canvas, labels, values, formatter) {
    var fallback = getFallbackContainer(canvas);
    var max = Math.max.apply(null, (values || []).concat([0]));

    if (!fallback) {
      return;
    }

    canvas.hidden = true;
    fallback.hidden = false;
    fallback.innerHTML = "";

    (labels || []).forEach(function (label, index) {
      var row = document.createElement("div");
      row.className = "chart-fallback-row";

      var meta = document.createElement("div");
      meta.className = "chart-fallback-meta";
      meta.innerHTML = "<span>" + label + "</span><strong>" + (formatter ? formatter(values[index] || 0) : String(values[index] || 0)) + "</strong>";

      var track = document.createElement("div");
      track.className = "chart-fallback-track";

      var fill = document.createElement("span");
      fill.className = "chart-fallback-fill";
      fill.style.width = max > 0 ? Math.max(8, Math.round(((values[index] || 0) / max) * 100)) + "%" : "0%";

      track.appendChild(fill);
      row.appendChild(meta);
      row.appendChild(track);
      fallback.appendChild(row);
    });
  }

  function baseChartOptions(colors, axisOptions) {
    var options = axisOptions || {};

    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
          labels: {
            color: colors.text
          }
        }
      },
      scales: {
        x: {
          ticks: {
            color: colors.muted
          },
          grid: {
            color: colors.grid
          }
        },
        y: {
          beginAtZero: true,
          suggestedMax: options.suggestedMax,
          max: options.max,
          ticks: {
            color: colors.muted,
            precision: 0,
            stepSize: options.stepSize,
            callback: options.tickFormatter
          },
          grid: {
            color: colors.grid
          }
        }
      }
    };
  }

  function upsertWeeklyChart(data) {
    var canvas = state.elements.weeklyChart;
    if (!canvas || !window.Chart) {
      return;
    }

    var colors = getThemeColors();
    var peak = Math.max.apply(null, (data.weeklyValues || []).concat([0]));
    var options = baseChartOptions(colors, {
      suggestedMax: Math.max(3, peak + 1)
    });

    if (!state.weeklyChart) {
      state.weeklyChart = new window.Chart(canvas, {
        type: "line",
        data: {
          labels: data.weeklyLabels,
          datasets: [
            {
              label: "Completions",
              data: data.weeklyValues,
              borderColor: colors.primary,
              backgroundColor: "rgba(255, 123, 84, 0.18)",
              fill: true,
              tension: 0.35,
              pointRadius: 3,
              pointHoverRadius: 4,
              borderWidth: 3
            }
          ]
        },
        options: options
      });
    } else {
      state.weeklyChart.data.labels = data.weeklyLabels;
      state.weeklyChart.data.datasets[0].data = data.weeklyValues;
      state.weeklyChart.data.datasets[0].borderColor = colors.primary;
      state.weeklyChart.options = options;
      state.weeklyChart.update();
    }

    setChartEmptyState(canvas, !hasAnyData(data.weeklyValues), "Complete habits to populate this chart.");
  }

  function upsertRatioChart(data) {
    var canvas = state.elements.completionRatioChart;
    if (!canvas || !window.Chart) {
      return;
    }

    var colors = getThemeColors();
    var palette = [colors.primary, colors.accent, colors.secondary, colors.violet, colors.success];
    var showEmpty = !hasAnyData(data.ratioValues);

    if (!state.ratioChart) {
      state.ratioChart = new window.Chart(canvas, {
        type: "doughnut",
        data: {
          labels: data.ratioLabels,
          datasets: [
            {
              data: data.ratioValues,
              backgroundColor: palette,
              borderWidth: 0,
              hoverOffset: 8
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: colors.text,
                padding: 16,
                usePointStyle: true
              }
            }
          }
        }
      });
    } else {
      state.ratioChart.data.labels = data.ratioLabels;
      state.ratioChart.data.datasets[0].data = data.ratioValues;
      state.ratioChart.data.datasets[0].backgroundColor = palette;
      state.ratioChart.options.plugins.legend.labels.color = colors.text;
      state.ratioChart.update();
    }

    setChartEmptyState(canvas, showEmpty, "Category mix appears once completions are logged.");
  }

  function renderMetrics(data) {
    if (state.elements.analyticsLongestStreak) {
      state.elements.analyticsLongestStreak.textContent = String(data.longestStreak || 0) + " days";
    }

    if (state.elements.analyticsTotalCompleted) {
      state.elements.analyticsTotalCompleted.textContent = String(data.totalCompleted || 0);
    }

    if (state.elements.analyticsSuccessRate) {
      state.elements.analyticsSuccessRate.textContent = String(data.successRate || 0) + "%";
    }

    if (state.elements.analyticsBestWeekday) {
      state.elements.analyticsBestWeekday.textContent = data.bestWeekday || "-";
    }
  }

  function renderInsightList(container, items, emptyMessage) {
    if (!container) {
      return;
    }

    container.innerHTML = "";

    var list = Array.isArray(items) ? items : [];
    if (!list.length) {
      var placeholder = document.createElement("li");
      placeholder.textContent = emptyMessage || "Not enough data yet.";
      container.appendChild(placeholder);
      return;
    }

    list.forEach(function (item) {
      var row = document.createElement("li");
      row.textContent = item;
      container.appendChild(row);
    });
  }

  function renderHeatmap(weeks) {
    var grid = state.elements.heatmapGrid;
    var legend = state.elements.heatmapLegend;
    var activeCells = 0;

    if (!grid || !legend) {
      return;
    }

    grid.innerHTML = "";
    legend.innerHTML = "";

    if (!Array.isArray(weeks) || !weeks.length) {
      var empty = document.createElement("div");
      empty.className = "empty-state compact";
      empty.textContent = "Complete habits to build your calendar heatmap.";
      grid.appendChild(empty);
      return;
    }

    weeks.forEach(function (week) {
      activeCells += week.days.filter(function (day) {
        return Number(day.intensity) > 0;
      }).length;
    });

    if (activeCells < 3) {
      var placeholder = document.createElement("div");
      placeholder.className = "empty-state compact";
      placeholder.textContent = "Log a few more completion days to reveal a meaningful heatmap.";
      grid.appendChild(placeholder);
      return;
    }

    weeks.forEach(function (week) {
      var weekColumn = document.createElement("div");
      weekColumn.className = "heatmap-week";

      week.days.forEach(function (day) {
        var cell = document.createElement("span");
        cell.className = "heatmap-cell";
        cell.dataset.intensity = String(day.intensity || 0);
        cell.title = day.label;
        weekColumn.appendChild(cell);
      });

      grid.appendChild(weekColumn);
    });

    ["Less", "", "", "", "More"].forEach(function (label, index) {
      if (label) {
        var text = document.createElement("span");
        text.textContent = label;
        legend.appendChild(text);
      }

      if (index < 4) {
        var swatch = document.createElement("span");
        swatch.className = "heatmap-swatch";
        if (index > 0) {
          swatch.style.background = index === 1
            ? "color-mix(in srgb, var(--accent) 35%, transparent 65%)"
            : index === 2
              ? "color-mix(in srgb, var(--accent) 56%, transparent 44%)"
              : "linear-gradient(135deg, var(--accent), var(--secondary))";
        }
        legend.appendChild(swatch);
      }
    });
  }

  function resize() {
    if (state.weeklyChart) {
      state.weeklyChart.resize();
      state.weeklyChart.update("none");
    }

    if (state.ratioChart) {
      state.ratioChart.resize();
      state.ratioChart.update("none");
    }
  }

  function render(analyticsData) {
    if (!analyticsData) {
      return;
    }

    renderMetrics(analyticsData);
    renderHeatmap(analyticsData.heatmapWeeks);
    renderInsightList(
      state.elements.analyticsSmartInsights,
      analyticsData.smartInsights,
      "Your deeper behavior insights will appear here."
    );
    renderInsightList(
      state.elements.analyticsMoodInsights,
      analyticsData.moodInsights,
      "Log mood for a few days to unlock correlation insights."
    );

    if (!window.Chart) {
      renderFallbackBars(state.elements.weeklyChart, analyticsData.weeklyLabels, analyticsData.weeklyValues);
      renderFallbackBars(state.elements.completionRatioChart, analyticsData.ratioLabels, analyticsData.ratioValues, function (value) {
        return String(value);
      });
      setChartEmptyState(state.elements.weeklyChart, false);
      setChartEmptyState(state.elements.completionRatioChart, false);
      return;
    }

    if (state.elements.weeklyChart) {
      state.elements.weeklyChart.hidden = false;
    }

    if (state.elements.completionRatioChart) {
      state.elements.completionRatioChart.hidden = false;
    }

    var weeklyFallback = getFallbackContainer(state.elements.weeklyChart);
    var ratioFallback = getFallbackContainer(state.elements.completionRatioChart);
    if (weeklyFallback) {
      weeklyFallback.hidden = true;
    }
    if (ratioFallback) {
      ratioFallback.hidden = true;
    }

    upsertWeeklyChart(analyticsData);
    upsertRatioChart(analyticsData);
  }

  function init(config) {
    state.elements = config.elements || {};
  }

  window.AnalyticsModule = {
    init: init,
    render: render,
    resize: resize
  };
})();
