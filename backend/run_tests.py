"""
测试运行脚本
用于运行所有测试并生成测试报告
"""
import subprocess
import sys
import time

def run_tests():
    """运行所有测试"""
    print("=" * 50)
    print("开始运行测试...")
    print("=" * 50)
    
    # 1. 运行单元测试
    print("\n1. 运行单元测试...")
    start_time = time.time()
    result = subprocess.run(
        [sys.executable, "-m", "pytest", "tests/test_user.py", "tests/test_strategy.py", 
         "tests/test_broker.py", "tests/test_backtest.py", "tests/test_notification.py",
         "-v", "--tb=short"],
        capture_output=True,
        text=True
    )
    end_time = time.time()
    print(result.stdout)
    if result.stderr:
        print("错误输出:", result.stderr)
    print(f"单元测试耗时: {end_time - start_time:.2f}s\n")
    
    # 2. 运行集成测试
    print("\n2. 运行集成测试...")
    start_time = time.time()
    result = subprocess.run(
        [sys.executable, "-m", "pytest", "tests/test_integration.py", "-v", "--tb=short"],
        capture_output=True,
        text=True
    )
    end_time = time.time()
    print(result.stdout)
    if result.stderr:
        print("错误输出:", result.stderr)
    print(f"集成测试耗时: {end_time - start_time:.2f}s\n")
    
    # 3. 运行性能测试
    print("\n3. 运行性能测试...")
    start_time = time.time()
    result = subprocess.run(
        [sys.executable, "-m", "pytest", "tests/test_performance.py", "-v", "--tb=short", "-s"],
        capture_output=True,
        text=True
    )
    end_time = time.time()
    print(result.stdout)
    if result.stderr:
        print("错误输出:", result.stderr)
    print(f"性能测试耗时: {end_time - start_time:.2f}s\n")
    
    print("=" * 50)
    print("所有测试完成！")
    print("=" * 50)

if __name__ == "__main__":
    run_tests()
