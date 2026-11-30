# Base Makefile for an exercise: copy it into the exercise folder.
#   make          build (the program if a source has a main, else the objects)
#   make run      build and run the program
#   make test     build and run the unit tests in tests/*.test.cpp (doctest)
#   make clean    remove the objects; make fclean also removes the binaries
# Same flags as the moulinette: warnings as errors, ASan and UBSan.

NAME     := a.out
TEST     := tests.out
CXX      ?= c++
CXXFLAGS := -std=c++23 -Wall -Wextra -Werror -g -fsanitize=address,undefined -fno-omit-frame-pointer
ROOT     := $(shell git rev-parse --show-toplevel)

SRC      := $(wildcard *.cpp)
MAIN_SRC := $(shell grep -lE '^[[:space:]]*int[[:space:]]+main\b' $(SRC) /dev/null)
LIB_SRC  := $(filter-out $(MAIN_SRC),$(SRC))
TESTS    := $(wildcard tests/*.test.cpp)
OBJ      := $(SRC:.cpp=.o)
RM       := rm -f

all: $(if $(MAIN_SRC),$(NAME),$(LIB_SRC:.cpp=.o))

$(NAME): $(OBJ)
	$(CXX) $(CXXFLAGS) $^ -o $@

%.o: %.cpp $(wildcard *.hpp)
	$(CXX) $(CXXFLAGS) -c $< -o $@

run: $(NAME)
	./$(NAME)

test: $(TESTS) $(LIB_SRC)
	$(CXX) $(CXXFLAGS) -DDOCTEST_CONFIG_IMPLEMENT_WITH_MAIN -isystem $(ROOT)/third_party -I. $^ -o $(TEST)
	./$(TEST)

clean:
	$(RM) $(OBJ)

fclean: clean
	$(RM) $(NAME) $(TEST)

re: fclean all

.PHONY: all run test clean fclean re
